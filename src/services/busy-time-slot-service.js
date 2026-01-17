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
 * Format date to YYYY-MM-DD string
 * @param {Date} date - Date object
 * @returns {string} - Formatted date string
 */
function formatDate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/**
 * Mark a time slot as busy
 * @param {Date} date - The date
 * @param {Date} startTime - Start time
 * @param {Date} endTime - End time
 * @param {string} reason - Optional reason
 * @returns {Promise<object>} - API response
 */
export const markTimeSlotAsBusy = async (
  date,
  startTime,
  endTime,
  reason = null
) => {
  try {
    const response = await apiClient.post("/busyTimeSlots/markBusyTimeSlot", {
      date: formatDate(date),
      startTime: startTime.toISOString(),
      endTime: endTime.toISOString(),
      reason: reason,
    });

    if (response.data.success) {
      return {
        success: true,
        data: response.data.data,
        message: response.data.message,
      };
    }
    throw new Error(response.data.error || "Failed to mark time slot as busy");
  } catch (error) {
    console.error("Error marking time slot as busy:", error);
    throw new Error(
      error.response?.data?.error ||
        error.message ||
        "Failed to mark time slot as busy"
    );
  }
};

/**
 * Unmark a time slot as busy
 * @param {number} id - The ID of the busy time slot to remove
 * @returns {Promise<object>} - API response
 */
export const unmarkTimeSlotAsBusy = async (id) => {
  try {
    const response = await apiClient.delete(
      `/busyTimeSlots/unmarkBusyTimeSlot/${id}`
    );

    if (response.data.success) {
      return {
        success: true,
        data: response.data.data,
        message: response.data.message,
      };
    }
    throw new Error(
      response.data.error || "Failed to unmark time slot as busy"
    );
  } catch (error) {
    console.error("Error unmarking time slot as busy:", error);
    throw new Error(
      error.response?.data?.error ||
        error.message ||
        "Failed to unmark time slot as busy"
    );
  }
};

/**
 * Check if a time slot is busy
 * @param {Date} date - The date to check
 * @param {Date} startTime - Start time
 * @param {Date} endTime - End time
 * @returns {Promise<boolean>} - True if the time slot is busy
 */
export const isTimeSlotBusy = async (date, startTime, endTime) => {
  try {
    const response = await apiClient.get("/busyTimeSlots/isTimeSlotBusy", {
      params: {
        date: formatDate(date),
        startTime: startTime.toISOString(),
        endTime: endTime.toISOString(),
      },
    });

    if (response.data.success) {
      return response.data.data?.isBusy || false;
    }
    throw new Error(
      response.data.error || "Failed to check if time slot is busy"
    );
  } catch (error) {
    console.error("Error checking if time slot is busy:", error);
    throw new Error(
      error.response?.data?.error ||
        error.message ||
        "Failed to check if time slot is busy"
    );
  }
};

/**
 * Get all busy time slots for a date
 * @param {Date} date - The date to get busy time slots for
 * @returns {Promise<Array>} - Array of busy time slot records
 */
export const getBusyTimeSlotsForDate = async (date) => {
  try {
    const response = await apiClient.get(
      "/busyTimeSlots/getBusyTimeSlotsForDate",
      {
        params: {
          date: formatDate(date),
        },
      }
    );

    if (response.data.success) {
      return response.data.data || [];
    }
    throw new Error(
      response.data.error || "Failed to get busy time slots for date"
    );
  } catch (error) {
    console.error("Error getting busy time slots for date:", error);
    throw new Error(
      error.response?.data?.error ||
        error.message ||
        "Failed to get busy time slots for date"
    );
  }
};

/**
 * Get all busy time slots within a date range
 * @param {Date} startDate - Start date
 * @param {Date} endDate - End date
 * @returns {Promise<Array>} - Array of busy time slot records
 */
export const getAllBusyTimeSlots = async (startDate = null, endDate = null) => {
  try {
    const params = {};
    if (startDate) {
      params.startDate = formatDate(startDate);
    }
    if (endDate) {
      params.endDate = formatDate(endDate);
    }

    const response = await apiClient.get("/busyTimeSlots/getAllBusyTimeSlots", {
      params,
    });

    if (response.data.success) {
      return response.data.data || [];
    }
    throw new Error(response.data.error || "Failed to get all busy time slots");
  } catch (error) {
    console.error("Error getting all busy time slots:", error);
    throw new Error(
      error.response?.data?.error ||
        error.message ||
        "Failed to get all busy time slots"
    );
  }
};
