import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Clock, Building2, User, FileText, X, Calendar } from "lucide-react";
import { useToast } from "../../contexts/ToastContext";
import { useAuth } from "../../contexts/AuthContext";
import { getAllUnits } from "../../services/unit-service";
import {
  createAppointment,
  getAllAppointments,
} from "../../services/appointment-service";
import { getAllBusyDays } from "../../services/busy-day-service";
import { getBusyTimeSlotsForDate } from "../../services/busy-time-slot-service";
import DropdownComponent from "../../components/Dropdown";
import DatepickerComponent from "../../components/Datepicker";
import depedLogo from "../../assets/deped_logo.png";

export default function AppointmentForm({ onClose, onBack }) {
  const { showSuccess, showError, showWarning } = useToast();
  const { user } = useAuth(); // Get authenticated user (if logged in)

  // Form state
  const [units, setUnits] = useState([]);

  // Initialize with today's date
  const getTodayDate = () => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return today;
  };

  const [formData, setFormData] = useState({
    unitId: "",
    fullName: "",
    particulars: "",
    appointmentDate: getTodayDate(),
    startTime: "",
    endTime: "",
  });

  const [loading, setLoading] = useState(false);
  const [unitsLoading, setUnitsLoading] = useState(true);
  const [errors, setErrors] = useState({});
  const [showDatePickerModal, setShowDatePickerModal] = useState(false);
  const [showAppointmentsModal, setShowAppointmentsModal] = useState(false);
  const [availableAppointments, setAvailableAppointments] = useState([]);
  const [appointmentsLoading, setAppointmentsLoading] = useState(false);
  const [busyDays, setBusyDays] = useState(new Set());
  const [busyTimeSlots, setBusyTimeSlots] = useState([]);

  // Fetch busy days on component mount
  useEffect(() => {
    const fetchBusyDays = async () => {
      try {
        const result = await getAllBusyDays();
        if (result.success) {
          const busyDatesSet = new Set(
            result.data.map((bd) => {
              // Extract date components directly to avoid timezone issues
              const date = new Date(bd.date);
              const year = date.getFullYear();
              const month = String(date.getMonth() + 1).padStart(2, "0");
              const day = String(date.getDate()).padStart(2, "0");
              return `${year}-${month}-${day}`;
            })
          );
          setBusyDays(busyDatesSet);
        }
      } catch (error) {
        console.error("Error fetching busy days:", error);
      }
    };

    fetchBusyDays();
  }, []);

  // Fetch units on component mount
  useEffect(() => {
    const fetchUnits = async () => {
      try {
        setUnitsLoading(true);
        const result = await getAllUnits(true);
        if (result.success) {
          setUnits(result.data);
        }
      } catch (error) {
        showError("Failed to load units. Please refresh the page.");
        console.error("Error fetching units:", error);
      } finally {
        setUnitsLoading(false);
      }
    };

    fetchUnits();
  }, [showError]);

  // Function to fetch appointments (extracted for reuse)
  const fetchAppointments = useCallback(
    async (dateToFetch) => {
      const date = dateToFetch || formData.appointmentDate;
      if (!date) {
        setAvailableAppointments([]);
        return;
      }

      try {
        setAppointmentsLoading(true);
        // Format date as YYYY-MM-DD for API (use local date, not UTC)
        const selectedDate = new Date(date);
        const year = selectedDate.getFullYear();
        const month = String(selectedDate.getMonth() + 1).padStart(2, "0");
        const day = String(selectedDate.getDate()).padStart(2, "0");
        const dateStr = `${year}-${month}-${day}`;

        const result = await getAllAppointments({
          date: dateStr,
          isDeleted: false,
        });

        if (result.success) {
          setAvailableAppointments(result.data || []);
        }
      } catch (error) {
        console.error("Error fetching appointments:", error);
        setAvailableAppointments([]);
      } finally {
        setAppointmentsLoading(false);
      }
    },
    [formData.appointmentDate]
  );

  // Fetch available appointments when date changes
  useEffect(() => {
    fetchAppointments();
  }, [fetchAppointments]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
    // Clear error for this field when user starts typing
    if (errors[name]) {
      setErrors((prev) => ({
        ...prev,
        [name]: "",
      }));
    }
  };

  const handleUnitSelect = (item) => {
    setFormData((prev) => ({
      ...prev,
      unitId: item.value,
    }));
    // Clear error for unitId when user selects
    if (errors.unitId) {
      setErrors((prev) => ({
        ...prev,
        unitId: "",
      }));
    }
  };

  const handleDateChange = (date) => {
    setFormData((prev) => ({
      ...prev,
      appointmentDate: date,
    }));
    // Clear error for appointmentDate when user selects
    if (errors.appointmentDate) {
      setErrors((prev) => ({
        ...prev,
        appointmentDate: "",
      }));
    }
  };

  // Get selected unit name for display
  const selectedUnit = units.find(
    (unit) => unit.id === parseInt(formData.unitId)
  );
  const unitDropdownLabel = selectedUnit
    ? selectedUnit.name
    : unitsLoading
    ? "Loading units..."
    : "Select a unit";

  const validateForm = () => {
    const newErrors = {};

    if (!formData.unitId) {
      newErrors.unitId = "Please select a unit";
    }
    if (!formData.fullName.trim()) {
      newErrors.fullName = "Full name is required";
    }
    if (!formData.particulars.trim()) {
      newErrors.particulars = "Particulars are required";
    }
    if (!formData.appointmentDate) {
      newErrors.appointmentDate = "Appointment date is required";
    }
    if (!formData.startTime) {
      newErrors.startTime = "Start time is required";
    }
    if (!formData.endTime) {
      newErrors.endTime = "End time is required";
    }

    // Validate time logic
    if (formData.startTime && formData.endTime) {
      if (formData.startTime >= formData.endTime) {
        newErrors.endTime = "End time must be after start time";
      }

      // Check if appointment overlaps with lunch break (12:00 PM - 1:00 PM)
      const [startHours, startMinutes] = formData.startTime
        .split(":")
        .map(Number);
      const [endHours, endMinutes] = formData.endTime.split(":").map(Number);
      const startTotal = startHours * 60 + startMinutes;
      const endTotal = endHours * 60 + endMinutes;

      const lunchStart = 12 * 60; // 12:00 PM in minutes
      const lunchEnd = 13 * 60; // 1:00 PM in minutes
      if (
        (startTotal < lunchEnd && endTotal > lunchStart) ||
        (startTotal >= lunchStart && startTotal < lunchEnd) ||
        (endTotal > lunchStart && endTotal <= lunchEnd)
      ) {
        newErrors.startTime =
          "Appointments cannot be scheduled during lunch break (12:00 PM - 1:00 PM)";
        newErrors.endTime =
          "Appointments cannot be scheduled during lunch break (12:00 PM - 1:00 PM)";
      }
    }

    // Validate date is not in the past
    if (formData.appointmentDate) {
      const selectedDate = new Date(formData.appointmentDate);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      if (selectedDate < today) {
        newErrors.appointmentDate = "Appointment date cannot be in the past";
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) {
      showWarning("Please fill in all required fields correctly");
      return;
    }

    setLoading(true);

    try {
      // Format dates and times for API
      // Use local date components to create dates that represent the user's local time
      const selectedDate = new Date(formData.appointmentDate);
      const year = selectedDate.getFullYear();
      const month = selectedDate.getMonth();
      const day = selectedDate.getDate();

      // Create appointmentDate at midnight local time (will be converted to UTC by toISOString)
      const appointmentDate = new Date(year, month, day, 0, 0, 0, 0);

      // Combine date with time for start and end times - use local time
      const [startHours, startMinutes] = formData.startTime.split(":");
      const startTime = new Date(
        year,
        month,
        day,
        parseInt(startHours),
        parseInt(startMinutes),
        0,
        0
      );

      const [endHours, endMinutes] = formData.endTime.split(":");
      const endTime = new Date(
        year,
        month,
        day,
        parseInt(endHours),
        parseInt(endMinutes),
        0,
        0
      );

      // Create appointment data
      const appointmentData = {
        fullName: formData.fullName.trim(),
        unitId: parseInt(formData.unitId),
        appointmentDate: appointmentDate,
        appointmentStartTime: startTime,
        appointmentEndTime: endTime,
        appointmentStatus: "pending",
        agenda: formData.particulars.trim() || null, // Map particulars to agenda
        // userId will be automatically populated from cookie if user is authenticated
      };

      // Call API to create appointment
      const response = await createAppointment(appointmentData);

      if (response.success) {
        showSuccess("Appointment request submitted successfully!");

        // Refresh the appointments list to show the new appointment
        const currentDate = formData.appointmentDate;
        fetchAppointments(currentDate);

        // Reset form after showing success
        setTimeout(() => {
          setFormData({
            unitId: "",
            fullName: "",
            particulars: "",
            appointmentDate: getTodayDate(),
            startTime: "",
            endTime: "",
          });
        }, 2000);

        // Call onBack if provided, otherwise just close
        if (onBack) {
          setTimeout(() => {
            onBack();
          }, 2000);
        }
      }
    } catch (error) {
      // Handle specific error messages from API
      const errorMessage =
        error.message || "Failed to submit appointment request";

      // Check for conflict/time slot errors
      if (
        errorMessage.toLowerCase().includes("conflict") ||
        errorMessage.toLowerCase().includes("time slot") ||
        errorMessage.toLowerCase().includes("already an appointment")
      ) {
        showError(
          "Conflict appointment time: There is already an appointment scheduled for this time slot. Please choose a different time."
        );
      } else if (
        errorMessage.includes("deadline") ||
        errorMessage.includes("2:00 PM")
      ) {
        showWarning(errorMessage);
      } else if (errorMessage.includes("weekday")) {
        showWarning(errorMessage);
      } else if (errorMessage.includes("status code")) {
        // Hide technical status code errors, show generic message
        showError("Failed to submit appointment request. Please try again.");
      } else {
        showError(errorMessage);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    if (onBack) {
      onBack();
    } else if (onClose) {
      onClose();
    }
  };

  // Get minimum date (today) for datepicker
  const minDate = new Date();
  minDate.setHours(0, 0, 0, 0);

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-purple-100 to-purple-200 p-4 flex items-center justify-center">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="max-w-7xl mx-auto w-full"
      >
        {/* Header */}
        <div className="bg-gradient-to-r from-purple-600 to-purple-700 p-4 md:p-6 text-white rounded-t-2xl shadow-lg">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 md:gap-4">
              <img
                src={depedLogo}
                alt="DepEd Logo"
                className="w-8 h-8 md:w-12 md:h-12 object-contain"
              />
              <div>
                <h1 className="text-base md:text-xl font-bold">
                  Schedule Appointment
                </h1>
                <p className="text-purple-100 text-xs md:text-sm">
                  Office of the Schools Division Superintendent
                </p>
              </div>
            </div>
            <button
              onClick={handleCancel}
              className="p-1.5 md:p-2 hover:bg-purple-800 rounded-lg transition-colors"
              aria-label="Close"
            >
              <X className="w-4 h-4 md:w-5 md:h-5" />
            </button>
          </div>
        </div>

        {/* Two Panel Layout */}
        <div className="bg-white rounded-b-2xl shadow-2xl overflow-hidden">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-0 min-h-[600px] lg:min-h-[700px]">
            {/* Left Panel - Form Inputs */}
            <div className="p-4 md:p-6 lg:p-8 border-r-0 lg:border-r border-gray-200 flex items-center">
              <form
                onSubmit={handleSubmit}
                className="space-y-4 md:space-y-6 w-full"
              >
                {/* Unit Dropdown */}
                <motion.div
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.4, delay: 0.1 }}
                >
                  <label className="block text-xs md:text-sm font-semibold text-gray-700 mb-1.5 md:mb-2">
                    <Building2 className="w-3 h-3 md:w-4 md:h-4 inline mr-1.5 md:mr-2 text-purple-600" />
                    Unit <span className="text-red-500">*</span>
                  </label>
                  <DropdownComponent
                    label={unitDropdownLabel}
                    items={units.map((unit) => ({
                      id: unit.id,
                      label: unit.name,
                      value: unit.id.toString(),
                      onClick: () =>
                        handleUnitSelect({ value: unit.id.toString() }),
                    }))}
                    placement="bottom-start"
                    dismissOnClick={true}
                    disabled={unitsLoading}
                    buttonClassName={
                      errors.unitId ? "border-red-500" : "border-gray-300"
                    }
                    modalTitle="Select Unit"
                  />
                  {errors.unitId && (
                    <p className="text-red-500 text-xs mt-1">{errors.unitId}</p>
                  )}
                </motion.div>

                {/* Full Name */}
                <motion.div
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.4, delay: 0.2 }}
                >
                  <label className="block text-xs md:text-sm font-semibold text-gray-700 mb-1.5 md:mb-2">
                    <User className="w-3 h-3 md:w-4 md:h-4 inline mr-1.5 md:mr-2 text-purple-600" />
                    Full Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    name="fullName"
                    value={formData.fullName}
                    onChange={handleChange}
                    placeholder="Enter your full name"
                    className={`w-full px-3 py-2.5 md:px-4 md:py-3 text-sm border-2 rounded-lg bg-white text-gray-700 focus:outline-none focus:border-purple-600 transition-colors ${
                      errors.fullName ? "border-red-500" : "border-gray-300"
                    }`}
                  />
                  {errors.fullName && (
                    <p className="text-red-500 text-xs mt-1">
                      {errors.fullName}
                    </p>
                  )}
                </motion.div>

                {/* Appointment Date */}
                <motion.div
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.4, delay: 0.3 }}
                >
                  <label className="block text-xs md:text-sm font-semibold text-gray-700 mb-1.5 md:mb-2">
                    <Calendar className="w-3 h-3 md:w-4 md:h-4 inline mr-1.5 md:mr-2 text-purple-600" />
                    Appointment Date <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={
                      formData.appointmentDate
                        ? new Date(formData.appointmentDate).toLocaleDateString(
                            "en-US",
                            {
                              year: "numeric",
                              month: "long",
                              day: "numeric",
                            }
                          )
                        : ""
                    }
                    placeholder="Select a date from the calendar"
                    readOnly
                    onClick={() => {
                      // On mobile, open datepicker modal
                      setShowDatePickerModal(true);
                    }}
                    className={`w-full px-3 py-2.5 md:px-4 md:py-3 text-sm border-2 rounded-lg bg-white text-gray-700 focus:outline-none focus:border-purple-600 transition-colors cursor-pointer lg:cursor-default ${
                      errors.appointmentDate
                        ? "border-red-500"
                        : "border-gray-300"
                    }`}
                  />
                  {errors.appointmentDate && (
                    <p className="text-red-500 text-xs mt-1">
                      {errors.appointmentDate}
                    </p>
                  )}

                  {/* Show Appointments Button (Mobile only) */}
                  {formData.appointmentDate && (
                    <motion.button
                      type="button"
                      onClick={() => setShowAppointmentsModal(true)}
                      initial={{ opacity: 0, y: -5 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.3 }}
                      className="mt-2 w-full md:hidden px-4 py-2.5 text-sm bg-purple-600 text-white font-semibold rounded-lg hover:bg-purple-700 transition-colors"
                    >
                      Show Appointments
                    </motion.button>
                  )}
                </motion.div>

                {/* Particulars */}
                <motion.div
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.4, delay: 0.4 }}
                >
                  <label className="block text-xs md:text-sm font-semibold text-gray-700 mb-1.5 md:mb-2">
                    <FileText className="w-3 h-3 md:w-4 md:h-4 inline mr-1.5 md:mr-2 text-purple-600" />
                    Particulars <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    name="particulars"
                    value={formData.particulars}
                    onChange={handleChange}
                    placeholder="Describe the purpose of your appointment..."
                    rows={4}
                    className={`w-full px-3 py-2.5 md:px-4 md:py-3 text-sm border-2 rounded-lg bg-white text-gray-700 focus:outline-none focus:border-purple-600 transition-colors resize-none ${
                      errors.particulars ? "border-red-500" : "border-gray-300"
                    }`}
                  />
                  {errors.particulars && (
                    <p className="text-red-500 text-xs mt-1">
                      {errors.particulars}
                    </p>
                  )}
                </motion.div>

                {/* Time Fields */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 md:gap-4">
                  {/* Start Time */}
                  <motion.div
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.4, delay: 0.5 }}
                  >
                    <label className="block text-xs md:text-sm font-semibold text-gray-700 mb-1.5 md:mb-2">
                      <Clock className="w-3 h-3 md:w-4 md:h-4 inline mr-1.5 md:mr-2 text-purple-600" />
                      Start Time <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="time"
                      name="startTime"
                      value={formData.startTime}
                      onChange={handleChange}
                      className={`w-full px-3 py-2.5 md:px-4 md:py-3 text-sm border-2 rounded-lg bg-white text-gray-700 focus:outline-none focus:border-purple-600 transition-colors ${
                        errors.startTime ? "border-red-500" : "border-gray-300"
                      }`}
                    />
                    {errors.startTime && (
                      <p className="text-red-500 text-xs mt-1">
                        {errors.startTime}
                      </p>
                    )}
                  </motion.div>

                  {/* End Time */}
                  <motion.div
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.4, delay: 0.6 }}
                  >
                    <label className="block text-xs md:text-sm font-semibold text-gray-700 mb-1.5 md:mb-2">
                      <Clock className="w-3 h-3 md:w-4 md:h-4 inline mr-1.5 md:mr-2 text-purple-600" />
                      End Time <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="time"
                      name="endTime"
                      value={formData.endTime}
                      onChange={handleChange}
                      className={`w-full px-3 py-2.5 md:px-4 md:py-3 text-sm border-2 rounded-lg bg-white text-gray-700 focus:outline-none focus:border-purple-600 transition-colors ${
                        errors.endTime ? "border-red-500" : "border-gray-300"
                      }`}
                    />
                    {errors.endTime && (
                      <p className="text-red-500 text-xs mt-1">
                        {errors.endTime}
                      </p>
                    )}
                  </motion.div>
                </div>

                {/* Buttons */}
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.4, delay: 0.6 }}
                  className="flex gap-3 md:gap-4 pt-3 md:pt-4"
                >
                  <button
                    type="button"
                    onClick={handleCancel}
                    className="flex-1 px-4 py-2.5 md:px-6 md:py-3 text-sm md:text-base bg-gray-200 text-gray-700 font-semibold rounded-lg hover:bg-gray-300 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={loading || unitsLoading}
                    className="flex-1 px-4 py-2.5 md:px-6 md:py-3 text-sm md:text-base bg-purple-600 text-white font-semibold rounded-lg hover:bg-purple-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {loading ? "Submitting..." : "Submit Appointment"}
                  </button>
                </motion.div>
              </form>
            </div>

            {/* Right Panel - Calendar (Desktop only) */}
            <div className="hidden lg:block p-4 md:p-6 lg:p-8 bg-gray-50 flex flex-col min-h-full">
              <motion.div
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.5, delay: 0.2 }}
                className="w-full max-w-4xl mx-auto"
              >
                <h2 className="text-base md:text-lg font-semibold text-gray-700 mb-4 text-center">
                  Select Appointment Date
                </h2>
                <div className="flex flex-col lg:flex-row gap-4 items-start">
                  {/* Calendar */}
                  <div className="bg-white rounded-lg shadow-md p-3 md:p-4 flex-shrink-0 w-full lg:w-auto">
                    <DatepickerComponent
                      value={formData.appointmentDate}
                      onChange={handleDateChange}
                      minDate={minDate}
                      busyDays={busyDays}
                    />
                  </div>

                  {/* Available Appointments Section */}
                  <motion.div
                    initial={{ opacity: 0, x: 10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.3 }}
                    className="bg-white rounded-lg shadow-md p-3 md:p-4 flex-1 w-full lg:w-auto"
                  >
                    <h3 className="text-sm md:text-md font-semibold text-gray-700 mb-3">
                      Available Appointments
                    </h3>
                    <div className="space-y-2">
                      <p className="text-xs md:text-sm text-gray-600">
                        Selected Date:{" "}
                        <span className="font-semibold text-purple-600">
                          {formData.appointmentDate
                            ? new Date(
                                formData.appointmentDate
                              ).toLocaleDateString("en-US", {
                                year: "numeric",
                                month: "long",
                                day: "numeric",
                              })
                            : "No date selected"}
                        </span>
                      </p>
                      {appointmentsLoading ? (
                        <div className="text-xs md:text-sm text-gray-500 italic">
                          Loading appointments...
                        </div>
                      ) : (
                        <div className="space-y-2 max-h-48 overflow-y-auto">
                          {/* Busy Time Slots */}
                          {busyTimeSlots.map((busySlot) => {
                            const startTime = new Date(
                              busySlot.startTime
                            ).toLocaleTimeString("en-US", {
                              hour: "2-digit",
                              minute: "2-digit",
                            });
                            const endTime = new Date(
                              busySlot.endTime
                            ).toLocaleTimeString("en-US", {
                              hour: "2-digit",
                              minute: "2-digit",
                            });

                            return (
                              <div
                                key={busySlot.id}
                                className="border rounded p-2 text-xs bg-gray-100 border-gray-300 opacity-75"
                              >
                                <div className="flex items-center justify-between mb-1">
                                  <div className="font-semibold text-gray-600">
                                    {startTime} - {endTime}
                                  </div>
                                  <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-gray-200 text-gray-700">
                                    Busy
                                  </span>
                                </div>
                                <div className="text-gray-500 text-xs">
                                  Time slot unavailable
                                </div>
                              </div>
                            );
                          })}

                          {/* Existing Appointments */}
                          {availableAppointments.map((appointment) => {
                            const startTime = new Date(
                              appointment.appointmentStartTime
                            ).toLocaleTimeString("en-US", {
                              hour: "2-digit",
                              minute: "2-digit",
                            });
                            const endTime = new Date(
                              appointment.appointmentEndTime
                            ).toLocaleTimeString("en-US", {
                              hour: "2-digit",
                              minute: "2-digit",
                            });
                            const status =
                              appointment.appointmentStatus || "pending";
                            const isPending = status === "pending";
                            const isApproved = status === "approved";

                            return (
                              <div
                                key={appointment.id}
                                className={`border rounded p-2 text-xs ${
                                  isPending
                                    ? "bg-yellow-50 border-yellow-300"
                                    : isApproved
                                    ? "bg-green-50 border-green-300"
                                    : "bg-purple-50 border-purple-200"
                                }`}
                              >
                                <div className="flex items-center justify-between mb-1">
                                  <div
                                    className={`font-semibold ${
                                      isPending
                                        ? "text-yellow-700"
                                        : isApproved
                                        ? "text-green-700"
                                        : "text-purple-700"
                                    }`}
                                  >
                                    {startTime} - {endTime}
                                  </div>
                                  <span
                                    className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                                      isPending
                                        ? "bg-yellow-200 text-yellow-800"
                                        : isApproved
                                        ? "bg-green-200 text-green-800"
                                        : status === "rejected"
                                        ? "bg-red-200 text-red-800"
                                        : "bg-purple-200 text-purple-800"
                                    }`}
                                  >
                                    {status}
                                  </span>
                                </div>
                                <div className="text-gray-600">
                                  {appointment.fullName ||
                                    appointment.user?.fullName ||
                                    "Guest"}
                                </div>
                                <div className="text-gray-500">
                                  {appointment.unit?.name || "N/A"}
                                </div>
                              </div>
                            );
                          })}
                          {availableAppointments.length === 0 &&
                            busyTimeSlots.length === 0 && (
                              <div className="text-xs md:text-sm text-gray-500 italic">
                                {formData.appointmentDate
                                  ? "No appointments scheduled for this date."
                                  : "Please select a date to view available appointments."}
                              </div>
                            )}
                        </div>
                      )}
                    </div>
                  </motion.div>
                </div>
              </motion.div>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Mobile Date Picker Modal */}
      <AnimatePresence>
        {showDatePickerModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 lg:hidden"
            onClick={() => setShowDatePickerModal(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              transition={{ duration: 0.3 }}
              className="bg-white rounded-2xl w-full max-w-md max-h-[90vh] flex flex-col overflow-hidden shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Modal Header */}
              <div className="bg-purple-600 text-white p-3 md:p-4 flex items-center justify-between flex-shrink-0">
                <h3 className="text-base md:text-lg font-semibold">
                  Select Appointment Date
                </h3>
                <button
                  type="button"
                  onClick={() => setShowDatePickerModal(false)}
                  className="p-1 hover:bg-purple-700 rounded transition-colors"
                >
                  <X className="w-4 h-4 md:w-5 md:h-5" />
                </button>
              </div>

              {/* Modal Content - Datepicker */}
              <div className="flex-1 overflow-y-auto p-4">
                <DatepickerComponent
                  value={formData.appointmentDate}
                  onChange={(date) => {
                    handleDateChange(date);
                    setShowDatePickerModal(false);
                  }}
                  minDate={minDate}
                  busyDays={busyDays}
                />
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Mobile Appointments Modal */}
      <AnimatePresence>
        {showAppointmentsModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 lg:hidden"
            onClick={() => setShowAppointmentsModal(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              transition={{ duration: 0.3 }}
              className="bg-white rounded-2xl w-full max-w-md max-h-[80vh] flex flex-col overflow-hidden shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Modal Header */}
              <div className="bg-purple-600 text-white p-3 md:p-4 flex items-center justify-between flex-shrink-0">
                <div>
                  <h3 className="text-base md:text-lg font-semibold">
                    Available Appointments
                  </h3>
                  {formData.appointmentDate && (
                    <p className="text-xs md:text-sm text-purple-100 mt-1">
                      {new Date(formData.appointmentDate).toLocaleDateString(
                        "en-US",
                        {
                          year: "numeric",
                          month: "long",
                          day: "numeric",
                        }
                      )}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setShowAppointmentsModal(false)}
                  className="p-1 hover:bg-purple-700 rounded transition-colors"
                >
                  <X className="w-4 h-4 md:w-5 md:h-5" />
                </button>
              </div>

              {/* Modal Content - Appointments List */}
              <div
                className="flex-1 overflow-y-auto min-h-0"
                style={{ maxHeight: "calc(80vh - 100px)" }}
              >
                <div className="p-3 md:p-4">
                  {appointmentsLoading ? (
                    <div className="text-center py-8">
                      <p className="text-sm text-gray-500 italic">
                        Loading appointments...
                      </p>
                    </div>
                  ) : availableAppointments.length > 0 ? (
                    <div className="space-y-3">
                      {availableAppointments.map((appointment) => {
                        const startTime = new Date(
                          appointment.appointmentStartTime
                        ).toLocaleTimeString("en-US", {
                          hour: "2-digit",
                          minute: "2-digit",
                        });
                        const endTime = new Date(
                          appointment.appointmentEndTime
                        ).toLocaleTimeString("en-US", {
                          hour: "2-digit",
                          minute: "2-digit",
                        });
                        const status =
                          appointment.appointmentStatus || "pending";
                        const isPending = status === "pending";
                        const isApproved = status === "approved";

                        return (
                          <div
                            key={appointment.id}
                            className={`border rounded-lg p-3 ${
                              isPending
                                ? "bg-yellow-50 border-yellow-300"
                                : isApproved
                                ? "bg-green-50 border-green-300"
                                : "bg-purple-50 border-purple-200"
                            }`}
                          >
                            <div className="flex items-center justify-between mb-1">
                              <div
                                className={`font-semibold text-sm ${
                                  isPending
                                    ? "text-yellow-700"
                                    : isApproved
                                    ? "text-green-700"
                                    : "text-purple-700"
                                }`}
                              >
                                {startTime} - {endTime}
                              </div>
                              <span
                                className={`px-2 py-1 rounded-full text-xs font-medium ${
                                  isPending
                                    ? "bg-yellow-200 text-yellow-800"
                                    : isApproved
                                    ? "bg-green-200 text-green-800"
                                    : status === "rejected"
                                    ? "bg-red-200 text-red-800"
                                    : "bg-purple-200 text-purple-800"
                                }`}
                              >
                                {status}
                              </span>
                            </div>
                            <div className="text-gray-700 text-sm">
                              {appointment.fullName ||
                                appointment.user?.fullName ||
                                "Guest"}
                            </div>
                            <div className="text-gray-600 text-xs mt-1">
                              {appointment.unit?.name || "N/A"}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="text-center py-8">
                      <p className="text-sm text-gray-500 italic">
                        No appointments scheduled for this date.
                      </p>
                      <p className="text-xs text-gray-400 mt-2">
                        Available appointments will be displayed here.
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
