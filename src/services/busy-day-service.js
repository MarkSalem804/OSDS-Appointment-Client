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

/**
 * Busy Day Service
 */

/**
 * Mark a day as busy
 * @param {Date|string} date - The date to mark as busy
 * @returns {Promise<object>} - Result with busy day and moved appointments
 */
export const markDayAsBusy = async (date) => {
  try {
    // Format date as YYYY-MM-DD to avoid timezone issues
    const formatLocalDate = (date) => {
      if (!(date instanceof Date)) return date;
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, "0");
      const day = String(date.getDate()).padStart(2, "0");
      return `${year}-${month}-${day}`;
    };

    const formattedDate = formatLocalDate(
      date instanceof Date ? date : new Date(date)
    );

    const response = await apiClient.post("/busyDays/markBusy", {
      date: formattedDate,
    });

    if (response.data.success) {
      return {
        success: true,
        data: response.data.data,
        message: response.data.message,
      };
    }
    throw new Error(response.data.error || "Failed to mark day as busy");
  } catch (error) {
    throw new Error(error.message || "Failed to mark day as busy");
  }
};

/**
 * Unmark a day as busy
 * @param {Date|string} date - The date to unmark
 * @returns {Promise<object>} - Unmarked busy day record
 */
export const unmarkDayAsBusy = async (date) => {
  try {
    // Format date as YYYY-MM-DD to avoid timezone issues
    const formatLocalDate = (date) => {
      if (!(date instanceof Date)) return date;
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, "0");
      const day = String(date.getDate()).padStart(2, "0");
      return `${year}-${month}-${day}`;
    };

    const formattedDate = formatLocalDate(
      date instanceof Date ? date : new Date(date)
    );

    const response = await apiClient.post("/busyDays/unmarkBusy", {
      date: formattedDate,
    });

    if (response.data.success) {
      return {
        success: true,
        data: response.data.data,
        message: response.data.message,
      };
    }
    throw new Error(response.data.error || "Failed to unmark day as busy");
  } catch (error) {
    throw new Error(error.message || "Failed to unmark day as busy");
  }
};

/**
 * Check if a day is busy
 * @param {Date|string} date - The date to check
 * @returns {Promise<boolean>} - True if the day is busy
 */
export const isDayBusy = async (date) => {
  try {
    // Format date as YYYY-MM-DD to avoid timezone issues
    const formatLocalDate = (date) => {
      if (!(date instanceof Date)) return date;
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, "0");
      const day = String(date.getDate()).padStart(2, "0");
      return `${year}-${month}-${day}`;
    };

    const formattedDate = formatLocalDate(
      date instanceof Date ? date : new Date(date)
    );

    const response = await apiClient.get("/busyDays/isBusy", {
      params: { date: formattedDate },
    });

    if (response.data.success) {
      return response.data.data.isBusy;
    }
    throw new Error(response.data.error || "Failed to check if day is busy");
  } catch (error) {
    throw new Error(error.message || "Failed to check if day is busy");
  }
};

/**
 * Get all busy days
 * @param {Date|string} startDate - Optional start date filter
 * @param {Date|string} endDate - Optional end date filter
 * @returns {Promise<Array>} - Array of busy day records
 */
export const getAllBusyDays = async (startDate = null, endDate = null) => {
  try {
    const formatLocalDate = (date) => {
      if (!date) return null;
      if (!(date instanceof Date)) return date;
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, "0");
      const day = String(date.getDate()).padStart(2, "0");
      return `${year}-${month}-${day}`;
    };

    const params = {};
    if (startDate) {
      params.startDate = formatLocalDate(
        startDate instanceof Date ? startDate : new Date(startDate)
      );
    }
    if (endDate) {
      params.endDate = formatLocalDate(
        endDate instanceof Date ? endDate : new Date(endDate)
      );
    }

    const response = await apiClient.get("/busyDays/getAllBusyDays", {
      params,
    });

    if (response.data.success) {
      return {
        success: true,
        data: response.data.data,
        count: response.data.count,
        message: response.data.message,
      };
    }
    throw new Error(response.data.error || "Failed to get all busy days");
  } catch (error) {
    throw new Error(error.message || "Failed to get all busy days");
  }
};

export default {
  markDayAsBusy,
  unmarkDayAsBusy,
  isDayBusy,
  getAllBusyDays,
};
