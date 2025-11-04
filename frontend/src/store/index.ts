import { combineReducers, configureStore } from "@reduxjs/toolkit";
import themeReducer from "./themeSlice";
import feedbackReducer from "./feedbackSlice";
import authReducer from "./authSlice";
import { loadTheme, saveTheme } from "@/utilities/localStorage";

const rootReducer = combineReducers({
  theme: themeReducer,
  feedback: feedbackReducer,
  auth: authReducer,
});

const preloadedState = {
  theme: loadTheme(),
};

export const store = configureStore({
  reducer: rootReducer,
  preloadedState,
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({ serializableCheck: false }),
});

store.subscribe(() => {
  saveTheme(store.getState().theme);
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
