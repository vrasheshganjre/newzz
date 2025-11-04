import { useDispatch, useSelector } from "react-redux";
import { Link, useNavigate, useLocation } from "react-router-dom"; // Corrected import
import { Moon, Sun } from "lucide-react";
import { RootState } from "@/store"; // Assumes store is at src/store/index.ts or similar
import { toggleTheme } from "@/store/themeSlice";
import { Button } from "./ui/button";
import { Toggle } from "./ui/toggle";
import { useAuth, useLogout } from "@/hooks/useAuth"; // Import auth hooks
import apiClient from "@/api/apiClient"; // We still use this to get the baseURL

function Header() {
  const theme = useSelector((state: RootState) => state.theme.mode);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation(); // Get location to fix click logic

  // --- Authentication ---
  const { user, isLoading } = useAuth();
  const logout = useLogout();

  const handleLogin = () => {
    // This is the key change!
    // Instead of an axios call, we navigate the browser directly.
    // Flask's /auth/login will set the session cookie and then
    // redirect the user to Google. This keeps the user in a
    // single, stateful browser session.
    try {
      const loginUrl = `${apiClient.defaults.baseURL}/auth/login`;
      window.location.href = loginUrl;
    } catch (error) {
      console.error("Login navigation failed", error);
    }
  };
  // -----------------------

  const handleAboutClick = () => {
    if (location.pathname === "/about") {
      navigate("/about", { replace: true });
    } else {
      navigate("/about");
    }
  };

  return (
    <div className="flex items-center justify-between mb-6">
      <Link to="/" replace>
        <h1 className="ml-2 text-2xl font-bold">Newzz</h1>
      </Link>
      <div className="flex items-center gap-4">
        <Button variant="link" size="lg" onClick={handleAboutClick}>
          About
        </Button>

        {/* --- Auth Button Logic --- */}
        {isLoading ? (
          <Button variant="default" size="lg" disabled>
            Loading...
          </Button>
        ) : user ? (
          <>
            <Button variant="outline" size="lg" onClick={logout}>
              Log Out
            </Button>
            <img
              src={user.picture}
              alt={user.name}
              className="w-10 h-10 rounded-full"
              referrerPolicy="no-referrer" // Fix for some Google profile pics not loading
            />
          </>
        ) : (
          <Button variant="default" size="lg" onClick={handleLogin}>
            Sign In
          </Button>
        )}
        {/* ------------------------- */}

        <Toggle
          pressed={theme === "dark"}
          onClick={() => dispatch(toggleTheme())}
          className="border border-gray-300 dark:border-gray-700"
        >
          {theme === "light" ? (
            <Sun className="w-5 h-5" />
          ) : (
            <Moon className="w-5 h-5" />
          )}
        </Toggle>
      </div>
    </div>
  );
}

export default Header;
