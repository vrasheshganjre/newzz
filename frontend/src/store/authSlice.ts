import { createSlice, createAsyncThunk, PayloadAction } from "@reduxjs/toolkit";
import type { RootState } from "../store";
import type {
  User,
  AuthState,
  AuthCheckResponse,
  AuthErrorResponse,
} from "../types/authTypes";
import apiClient from "@/api/apiClient";

/**
 * Async thunk to check if a user is authenticated.
 * This is called on app load to check for the HttpOnly auth cookie.
 * It hits the `/auth/@me` endpoint on the server.
 */
export const checkAuthStatus = createAsyncThunk<
  AuthCheckResponse, // Type of the successful return
  void, // Type of the thunk argument (none in this case)
  { rejectValue: AuthErrorResponse } // Type of the value returned on rejection
>("auth/checkAuthStatus", async (_, { rejectWithValue }) => {
  try {
    // Use .get() and axios will handle the request.
    // The `withCredentials: true` in apiClient ensures the cookie is sent.
    const response = await apiClient.get("/auth/@me");
    return response.data; // This will be { logged_in: true, user: {...} }
  } catch (error: any) {
    // axios throws an error on 4xx/5xx, which lands here.
    if (error.response && error.response.data) {
      // Pass the server's error message ({ logged_in: false, message: ... })
      return rejectWithValue(error.response.data as AuthErrorResponse);
    } else {
      // Handle network errors or other issues
      return rejectWithValue({ logged_in: false, message: error.message });
    }
  }
});

/**
 * Async thunk to log the user out.
 * It hits the `/auth/logout` endpoint, which clears the HttpOnly cookie.
 * On completion, it dispatches the `clearUser` reducer to clear the Redux state.
 */
export const logoutUser = createAsyncThunk(
  "auth/logoutUser",
  async (_, { dispatch }) => {
    try {
      await apiClient.post("/auth/logout");
    } catch (error) {
      // Log the error but proceed to clear the user state anyway
      console.error("Logout failed", error);
    }
    // Always clear the user in the Redux state, even if server call fails
    dispatch(clearUser());
    return;
  }
);

// Define the initial state for the auth slice
const initialState: AuthState = {
  user: null, // Holds the user object if logged in, otherwise null
  status: "idle", // 'idle' | 'loading' | 'succeeded' | 'failed'
  error: null, // Holds error information if a thunk fails
};

/**
 * The auth slice manages user authentication state,
 * including the current user object and auth status.
 */
const authSlice = createSlice({
  name: "auth",
  initialState,
  /**
   * Standard reducers for synchronous state updates.
   */
  reducers: {
    /**
     * Resets the auth state to its initial logged-out values.
     * Dispatched by the `logoutUser` thunk.
     */
    clearUser: (state) => {
      state.user = null;
      state.status = "idle";
      state.error = null;
    },
    /**
     * Directly sets a user in the state.
     * Can be used for testing or other specific use cases.
     */
    setUser: (state, action: PayloadAction<User>) => {
      state.user = action.payload;
      state.status = "succeeded";
      state.error = null;
    },
  },
  /**
   * Extra reducers handle state changes from async thunks.
   */
  extraReducers: (builder) => {
    builder
      // Handle the `checkAuthStatus` thunk's lifecycle
      .addCase(checkAuthStatus.pending, (state) => {
        state.status = "loading";
      })
      .addCase(checkAuthStatus.fulfilled, (state, action) => {
        // Handle both logged_in: true and false outcomes from a successful API call
        if (action.payload.logged_in) {
          state.user = action.payload.user!;
          state.status = "succeeded";
          state.error = null;
        } else {
          // Server responded, but user is not logged in
          state.user = null;
          state.status = "failed";
          state.error = action.payload;
        }
      })
      .addCase(checkAuthStatus.rejected, (state, action) => {
        // The thunk was rejected (e.g., 401, network error)
        state.user = null;
        state.status = "failed";
        state.error = action.payload;
      });
    // Note: `logoutUser` thunk is handled by it dispatching `clearUser` manually,
    // so we don't need a separate case for its fulfilled state here.
  },
});

// Export the synchronous actions
export const { clearUser, setUser } = authSlice.actions;

// --- Selectors ---

/**
 * Selects the current user object from the auth state.
 * Returns `null` if the user is not authenticated.
 */
export const selectCurrentUser = (state: RootState): User | null =>
  state.auth.user;

/**
 * Selects the current authentication status ('idle', 'loading', 'succeeded', 'failed').
 */
export const selectAuthStatus = (state: RootState): AuthState["status"] =>
  state.auth.status;

// Export the reducer as the default export
export default authSlice.reducer;
