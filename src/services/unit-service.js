/* eslint-disable no-useless-catch */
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
});

/**
 * Get all units
 * @param {boolean} activeOnly - Get only active units (default: true)
 * @returns {Promise<Array>} - Array of units
 */
export const getAllUnits = async (activeOnly = true) => {
  try {
    const url = activeOnly
      ? "/units/getAllUnits?isActive=true"
      : "/units/getAllUnits";
    const response = await apiClient.get(url);

    if (response.data.success) {
      return {
        success: true,
        data: response.data.data,
      };
    }
    throw new Error(response.data.error || "Failed to fetch units");
  } catch (error) {
    throw error;
  }
};

/**
 * Get unit by ID
 * @param {number} id - Unit ID
 * @returns {Promise<object>} - Unit object
 */
export const getUnitById = async (id) => {
  try {
    const response = await apiClient.get(`/units/getUnitById/${id}`);

    if (response.data.success) {
      return {
        success: true,
        data: response.data.data,
      };
    }
    throw new Error(response.data.error || "Failed to fetch unit");
  } catch (error) {
    throw error;
  }
};

export default {
  getAllUnits,
  getUnitById,
};
