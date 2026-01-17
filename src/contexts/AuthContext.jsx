import { createContext, useContext, useState, useEffect } from "react";
import {
  login as loginService,
  requestTemporaryAccount,
  logout as logoutService,
} from "../services/user-service";

const AuthContext = createContext(undefined);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    // Check if user is stored in localStorage
    // Token is now in httpOnly cookie, so we don't check for it
    const storedUser = localStorage.getItem("user");
    const storedProfile = localStorage.getItem("profile");

    if (storedUser && storedProfile) {
      setUser(JSON.parse(storedUser));
      setProfile(JSON.parse(storedProfile));
    }

    setLoading(false);
  }, []);

  async function signUp(email, password, fullName) {
    try {
      // This is for regular signup - currently not used in the app
      // The app uses requestTemporaryAccount instead
      const mockUser = {
        id: `user_${Date.now()}`,
        email: email,
      };

      const mockProfile = {
        id: mockUser.id,
        email: email,
        full_name: fullName,
        role: "user",
        created_at: new Date().toISOString(),
      };

      localStorage.setItem("user", JSON.stringify(mockUser));
      localStorage.setItem("profile", JSON.stringify(mockProfile));

      setUser(mockUser);
      setProfile(mockProfile);

      return { error: null };
    } catch (error) {
      return { error: error };
    }
  }

  async function signIn(email, password) {
    try {
      // Call the login API
      const result = await loginService(email, password);

      if (result.success && result.user) {
        const user = {
          id: result.user.id,
          email: result.user.email,
        };

        const profile = {
          id: result.user.id,
          email: result.user.email,
          full_name: result.user.fullName || email.split("@")[0],
          role: result.user.role || "user",
          isTemporary: result.user.isTemporary || false,
          unitId: result.user.unitId,
          positionTitle: result.user.positionTitle,
          contactNumber: result.user.contactNumber,
          created_at: result.user.createdAt,
        };

        // Store in localStorage
        localStorage.setItem("user", JSON.stringify(user));
        localStorage.setItem("profile", JSON.stringify(profile));
        // Token is already stored by the login service

        setUser(user);
        setProfile(profile);

        return { error: null };
      }

      return { error: new Error("Login failed") };
    } catch (error) {
      return { error: error };
    }
  }

  /**
   * Request temporary account
   * Sends temporary credentials to user's email
   * @param {string} email - User email
   * @returns {Promise<object>} - Success or error
   */
  async function requestTempAccount(email) {
    try {
      const result = await requestTemporaryAccount(email);

      if (result.success) {
        return { error: null, message: result.message };
      }

      return { error: new Error("Failed to request temporary account") };
    } catch (error) {
      return { error: error };
    }
  }

  async function signOut() {
    try {
      // Call logout endpoint to clear httpOnly cookie
      await logoutService();
    } catch (error) {
      // Even if logout fails, clear local state
      console.error("Logout error:", error);
    } finally {
      // Clear local storage
      localStorage.removeItem("user");
      localStorage.removeItem("profile");
      setUser(null);
      setProfile(null);
    }
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        loading,
        signUp,
        signIn,
        signOut,
        requestTempAccount,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
