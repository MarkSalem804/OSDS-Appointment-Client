import axios from "axios";

// Base API URL - adjust this based on your environment
const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:5200/api";

// Create axios instance with default config
const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
  withCredentials: true, // Required for httpOnly cookies
});

// Request interceptor - cookies are automatically sent with withCredentials: true
apiClient.interceptors.request.use(
  (config) => {
    // Cookies are automatically sent, no need to manually add token
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor (optional - for handling errors globally)
apiClient.interceptors.response.use(
  (response) => {
    return response;
  },
  (error) => {
    // Handle common errors
    if (error.response) {
      // If token is invalid or expired (401), clear user data
      if (error.response.status === 401) {
        localStorage.removeItem("user");
        localStorage.removeItem("profile");
        // Cookie will be cleared by logout endpoint or automatically expires
        // Optionally redirect to login page
        // window.location.href = "/login";
      }

      // Server responded with error status
      const errorMessage =
        error.response.data?.error ||
        error.response.data?.message ||
        "An error occurred";
      return Promise.reject(new Error(errorMessage));
    } else if (error.request) {
      // Request was made but no response received
      return Promise.reject(
        new Error("Network error. Please check your connection.")
      );
    } else {
      // Something else happened
      return Promise.reject(error);
    }
  }
);

/**
 * Authentication Service
 */

/**
 * Login user
 * @param {string} email - User email
 * @param {string} password - User password
 * @returns {Promise<object>} - User data
 */
export const login = async (email, password) => {
  const response = await apiClient.post("/users/login", {
    email,
    password,
  });

  if (response.data.success) {
    // Token is now in httpOnly cookie, automatically sent with requests
    return {
      success: true,
      user: response.data.user,
      message: response.data.message,
    };
  }
  throw new Error(response.data.error || "Login failed");
};

/**
 * Request temporary account
 * Sends temporary credentials to user's email
 * @param {string} email - User email
 * @returns {Promise<object>} - Success message
 */
export const requestTemporaryAccount = async (email) => {
  const response = await apiClient.post("/users/request-temporary-account", {
    email,
  });

  if (response.data.success) {
    return {
      success: true,
      message: response.data.message,
      user: response.data.user,
    };
  }
  throw new Error(response.data.error || "Failed to request temporary account");
};

/**
 * Change password
 * @param {number} userId - User ID
 * @param {string} currentPassword - Current password
 * @param {string} newPassword - New password
 * @returns {Promise<object>} - Updated user data
 */
export const changePassword = async (userId, currentPassword, newPassword) => {
  const response = await apiClient.post("/users/change-password", {
    userId,
    currentPassword,
    newPassword,
  });

  if (response.data.success) {
    return {
      success: true,
      message: response.data.message,
      user: response.data.user,
    };
  }
  throw new Error(response.data.error || "Failed to change password");
};

/**
 * Register new user (for admins)
 * @param {object} userData - User registration data
 * @returns {Promise<object>} - Created user data
 */
export const registerUser = async (userData) => {
  const response = await apiClient.post("/users/register", userData);

  if (response.data.success) {
    return {
      success: true,
      message: response.data.message,
      user: response.data.user,
    };
  }
  throw new Error(response.data.error || "Failed to register user");
};

/**
 * Update user (for users and admins)
 * @param {number} userId - User ID
 * @param {object} userData - User data to update
 * @returns {Promise<object>} - Updated user data
 */
export const updateUser = async (userId, userData) => {
  const response = await apiClient.put(`/users/updateUser/${userId}`, userData);

  if (response.data.success) {
    return {
      success: true,
      message: response.data.message,
      user: response.data.user,
    };
  }
  throw new Error(response.data.error || "Failed to update user");
};

/**
 * Reset password (for admins)
 * @param {number} userId - User ID
 * @returns {Promise<object>} - Success message
 */
export const resetPassword = async (userId) => {
  const response = await apiClient.post(`/users/reset-password/${userId}`);

  if (response.data.success) {
    return {
      success: true,
      message: response.data.message,
      user: response.data.user,
    };
  }
  throw new Error(response.data.error || "Failed to reset password");
};

/**
 * Get all users (for admins)
 * @param {object} filters - Optional filters (role, isActive, etc.)
 * @returns {Promise<object>} - Users data
 */
export const getAllUsers = async (filters = {}) => {
  try {
    const params = new URLSearchParams();

    if (filters.role) params.append("role", filters.role);
    if (filters.isActive !== undefined)
      params.append("isActive", filters.isActive);
    if (filters.search) params.append("search", filters.search);

    const queryString = params.toString();
    const url = `/users/getAllUsers${queryString ? `?${queryString}` : ""}`;

    const response = await apiClient.get(url);

    if (response.data.success) {
      return {
        success: true,
        data: response.data.data,
        count: response.data.count,
        message: response.data.message,
      };
    }
    throw new Error(response.data.error || "Failed to get users");
  } catch (error) {
    throw new Error(error.message || "Failed to get users");
  }
};

/**
 * Logout user - clears httpOnly cookie
 * @returns {Promise<object>} - Success message
 */
export const logout = async () => {
  const response = await apiClient.post("/users/logout");

  if (response.data.success) {
    return {
      success: true,
      message: response.data.message,
    };
  }
  throw new Error(response.data.error || "Failed to logout");
};

export default {
  login,
  requestTemporaryAccount,
  changePassword,
  registerUser,
  updateUser,
  resetPassword,
  getAllUsers,
  logout,
};
