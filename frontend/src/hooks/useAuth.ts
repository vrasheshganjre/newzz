import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  selectCurrentUser,
  selectAuthStatus,
  checkAuthStatus,
  logoutUser,
} from "../store/authSlice";
import { User } from "../types/authTypes";
import type { AppDispatch } from "../store";

/**
 * A hook to get the current authentication state and user.
 *
 * @returns An object containing the current user, the auth status, and a boolean isLoading flag.
 */
export const useAuth = (): {
  user: User | null;
  status: "idle" | "loading" | "succeeded" | "failed";
  isLoading: boolean;
} => {
  const user = useSelector(selectCurrentUser);
  const status = useSelector(selectAuthStatus);

  return {
    user,
    status,
    isLoading: status === "loading" || status === "idle",
  };
};

/**
 * A hook that checks the user's authentication status when a component mounts.
 * It only runs the check if the auth status is 'idle'.
 */
export const useCheckAuth = () => {
  const dispatch = useDispatch<AppDispatch>();
  const status = useSelector(selectAuthStatus);

  useEffect(() => {
    if (status === "idle") {
      dispatch(checkAuthStatus());
    }
  }, [dispatch, status]);
};

/**
 * A hook that provides a simple function to log the user out.
 *
 * @returns A function that, when called, will dispatch the logout action.
 */
export const useLogout = (): (() => void) => {
  const dispatch = useDispatch<AppDispatch>();

  const handleLogout = () => {
    dispatch(logoutUser());
  };

  return handleLogout;
};
