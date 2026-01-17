import axios from "axios";

// Base API URL - adjust this based on your environment
const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:5200/api";

// Create axios instance with default config (reuse the same instance config)
const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
  withCredentials: true, // Required for httpOnly cookies
});

/**
 * Appointment Service
 */

/**
 * Get all appointments with optional filters
 * @param {object} filters - Optional filters (status, date, userId, unitId, isDeleted)
 * @returns {Promise<object>} - Appointments data
 */
export const getAllAppointments = async (filters = {}) => {
  try {
    const params = new URLSearchParams();

    if (filters.status) params.append("status", filters.status);
    if (filters.date) params.append("date", filters.date);
    if (filters.userId) params.append("userId", filters.userId);
    if (filters.unitId) params.append("unitId", filters.unitId);
    if (filters.isDeleted !== undefined)
      params.append("isDeleted", filters.isDeleted);

    const queryString = params.toString();
    const url = `/appointments/getAllAppointments${
      queryString ? `?${queryString}` : ""
    }`;

    const response = await apiClient.get(url);

    if (response.data.success) {
      return {
        success: true,
        data: response.data.data,
        count: response.data.count,
        message: response.data.message,
      };
    }
    throw new Error(response.data.error || "Failed to get appointments");
  } catch (error) {
    throw new Error(error.message || "Failed to get appointments");
  }
};

/**
 * Get appointment by ID
 * @param {number} id - Appointment ID
 * @returns {Promise<object>} - Appointment data
 */
export const getAppointmentById = async (id) => {
  try {
    const response = await apiClient.get(
      `/appointments/getAppointmentById/${id}`
    );

    if (response.data.success) {
      return {
        success: true,
        data: response.data.data,
        message: response.data.message,
      };
    }
    throw new Error(response.data.error || "Failed to get appointment");
  } catch (error) {
    throw new Error(error.message || "Failed to get appointment");
  }
};

/**
 * Create appointment
 * @param {object} appointmentData - Appointment data
 * @param {string} appointmentData.fullName - Full name (required)
 * @param {number} appointmentData.unitId - Unit ID (required)
 * @param {string|Date} appointmentData.appointmentDate - Appointment date (required)
 * @param {string|Date} appointmentData.appointmentStartTime - Start time (required)
 * @param {string|Date} appointmentData.appointmentEndTime - End time (required)
 * @param {string} appointmentData.appointmentStatus - Status (optional, defaults to "pending")
 * @param {number} appointmentData.userId - User ID (optional, auto-populated if authenticated)
 * @returns {Promise<object>} - Created appointment data
 */
export const createAppointment = async (appointmentData) => {
  try {
    // Helper function to format date as local date string (YYYY-MM-DD) to avoid timezone shifts
    const formatLocalDate = (date) => {
      if (!(date instanceof Date)) return date;
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, "0");
      const day = String(date.getDate()).padStart(2, "0");
      return `${year}-${month}-${day}`;
    };

    // Convert dates to proper format
    // For appointmentDate, send as date string (YYYY-MM-DD) to avoid timezone issues
    // For times, send as ISO strings (server will handle timezone conversion)
    const formattedData = {
      fullName: appointmentData.fullName,
      unitId: appointmentData.unitId,
      appointmentDate: formatLocalDate(appointmentData.appointmentDate),
      appointmentStartTime:
        appointmentData.appointmentStartTime instanceof Date
          ? appointmentData.appointmentStartTime.toISOString()
          : appointmentData.appointmentStartTime,
      appointmentEndTime:
        appointmentData.appointmentEndTime instanceof Date
          ? appointmentData.appointmentEndTime.toISOString()
          : appointmentData.appointmentEndTime,
      appointmentStatus: appointmentData.appointmentStatus || "pending",
    };

    // Include agenda if provided
    if (appointmentData.agenda !== undefined) {
      formattedData.agenda = appointmentData.agenda || null;
    }

    // Only include userId if explicitly provided (for admin booking for others)
    if (appointmentData.userId) {
      formattedData.userId = appointmentData.userId;
    }

    const response = await apiClient.post(
      "/appointments/createAppointment",
      formattedData
    );

    if (response.data.success) {
      return {
        success: true,
        data: response.data.data,
        message: response.data.message,
      };
    }
    throw new Error(response.data.error || "Failed to create appointment");
  } catch (error) {
    // Handle axios errors with status codes
    if (error.response) {
      const status = error.response.status;
      const errorData = error.response.data;

      // Extract error message from response
      if (errorData?.error) {
        // Check if it's a conflict error
        if (
          status === 409 ||
          errorData.error.toLowerCase().includes("conflict") ||
          errorData.error.toLowerCase().includes("time slot")
        ) {
          throw new Error("Conflict appointment time: " + errorData.error);
        }
        throw new Error(errorData.error);
      }

      // Fallback for status code errors
      if (status === 409) {
        throw new Error(
          "Conflict appointment time: There is already an appointment scheduled for this time slot. Please choose a different time."
        );
      }

      throw new Error(
        errorData?.message || `Request failed with status code ${status}`
      );
    }

    // Handle network or other errors
    throw new Error(error.message || "Failed to create appointment");
  }
};

/**
 * Update appointment
 * @param {number} id - Appointment ID
 * @param {object} appointmentData - Appointment data to update (all fields optional)
 * @returns {Promise<object>} - Updated appointment data
 */
export const updateAppointment = async (id, appointmentData) => {
  try {
    // Convert dates to ISO string if they're Date objects
    const formattedData = {};

    if (appointmentData.appointmentDate !== undefined) {
      formattedData.appointmentDate =
        appointmentData.appointmentDate instanceof Date
          ? appointmentData.appointmentDate.toISOString()
          : appointmentData.appointmentDate;
    }

    if (appointmentData.appointmentStartTime !== undefined) {
      formattedData.appointmentStartTime =
        appointmentData.appointmentStartTime instanceof Date
          ? appointmentData.appointmentStartTime.toISOString()
          : appointmentData.appointmentStartTime;
    }

    if (appointmentData.appointmentEndTime !== undefined) {
      formattedData.appointmentEndTime =
        appointmentData.appointmentEndTime instanceof Date
          ? appointmentData.appointmentEndTime.toISOString()
          : appointmentData.appointmentEndTime;
    }

    if (appointmentData.appointmentStatus !== undefined) {
      formattedData.appointmentStatus = appointmentData.appointmentStatus;
    }

    if (appointmentData.unitId !== undefined) {
      formattedData.unitId = appointmentData.unitId;
    }

    if (appointmentData.userId !== undefined) {
      formattedData.userId = appointmentData.userId;
    }

    if (appointmentData.fullName !== undefined) {
      formattedData.fullName = appointmentData.fullName;
    }

    if (appointmentData.agenda !== undefined) {
      formattedData.agenda = appointmentData.agenda || null;
    }

    const response = await apiClient.put(
      `/appointments/updateAppointment/${id}`,
      formattedData
    );

    if (response.data.success) {
      return {
        success: true,
        data: response.data.data,
        message: response.data.message,
      };
    }
    throw new Error(response.data.error || "Failed to update appointment");
  } catch (error) {
    throw new Error(error.message || "Failed to update appointment");
  }
};

/**
 * Delete appointment (soft delete)
 * @param {number} id - Appointment ID
 * @returns {Promise<object>} - Success message
 */
export const deleteAppointment = async (id) => {
  try {
    const response = await apiClient.delete(
      `/appointments/deleteAppointment/${id}`
    );

    if (response.data.success) {
      return {
        success: true,
        message: response.data.message,
        data: response.data.data,
      };
    }
    throw new Error(response.data.error || "Failed to delete appointment");
  } catch (error) {
    throw new Error(error.message || "Failed to delete appointment");
  }
};

/**
 * Permanently delete appointment (hard delete)
 * @param {number} id - Appointment ID
 * @returns {Promise<object>} - Success message
 */
export const deleteAppointmentPermanent = async (id) => {
  try {
    const response = await apiClient.delete(
      `/appointments/deleteAppointmentPermanent/${id}`
    );

    if (response.data.success) {
      return {
        success: true,
        message: response.data.message,
        data: response.data.data,
      };
    }
    throw new Error(
      response.data.error || "Failed to permanently delete appointment"
    );
  } catch (error) {
    throw new Error(
      error.message || "Failed to permanently delete appointment"
    );
  }
};

export default {
  getAllAppointments,
  getAppointmentById,
  createAppointment,
  updateAppointment,
  deleteAppointment,
  deleteAppointmentPermanent,
};
