/**
 * Defines the shape of the User object we get from the backend.
 * This must match the 'user_data' object created in the
 * Flask /callback route.
 */
export interface User {
  google_id: string;
  name: string;
  email: string;
  picture: string;
}

/**
 * Defines the shape of the authentication state in the Redux store.
 */
export interface AuthState {
  user: User | null;
  status: "idle" | "loading" | "succeeded" | "failed";
  error: any | null; // Can be more specific if you know error shapes
}

/**
 * Defines the response from the /@me endpoint
 */
export interface AuthCheckResponse {
  logged_in: true;
  user: User;
}

/**
 * Defines the error response from the /@me endpoint
 */
export interface AuthErrorResponse {
  logged_in: false;
  message?: string;
}
