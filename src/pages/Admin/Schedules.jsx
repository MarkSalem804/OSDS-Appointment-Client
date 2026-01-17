import { useState, useMemo, useCallback, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Calendar,
  Clock,
  Building2,
  CheckCircle,
  ChevronDown,
  ChevronRight,
  Check,
  User,
  Mail,
  FileText,
  RefreshCw,
  Play,
  X,
} from "lucide-react";
import {
  updateAppointment,
  getAllAppointments,
} from "../../services/appointment-service";
import { getAllUnits } from "../../services/unit-service";
import { useToast } from "../../contexts/ToastContext";
import { Label, Select } from "flowbite-react";

export default function Schedules({
  appointments = [],
  loading = false,
  onRefresh,
}) {
  const { showSuccess, showError } = useToast();
  const [markingAsFinished, setMarkingAsFinished] = useState(new Set());
  const [queuingAppointments, setQueuingAppointments] = useState(new Set());
  const [expandedAppointments, setExpandedAppointments] = useState(new Set());
  const [openSections, setOpenSections] = useState({
    upcoming: true,
    ongoing: true,
    finished: false, // Finished section collapsed by default
    lapsed: false, // Lapsed section collapsed by default
  });
  const [showRescheduleModal, setShowRescheduleModal] = useState(false);
  const [selectedAppointment, setSelectedAppointment] = useState(null);
  const [units, setUnits] = useState([]);
  const [rescheduleData, setRescheduleData] = useState({
    appointmentDate: null,
    startTime: "",
    endTime: "",
    unitId: "",
  });
  const [rescheduleErrors, setRescheduleErrors] = useState({});
  const [rescheduleLoading, setRescheduleLoading] = useState(false);
  const [availableAppointments, setAvailableAppointments] = useState([]);
  // Categorize appointments into upcoming, ongoing, finished, and lapsed
  const categorizedSchedules = useMemo(() => {
    const now = new Date();
    const upcoming = [];
    const ongoing = [];
    const finished = [];
    const lapsed = [];

    appointments
      .filter((apt) => apt.appointmentStatus === "approved")
      .forEach((appointment) => {
        const startTime = new Date(appointment.appointmentStartTime);
        const endTime = new Date(appointment.appointmentEndTime);

        if (endTime < now) {
          // Appointment has ended
          finished.push(appointment);
        } else if (startTime <= now && endTime >= now) {
          // Check if appointment was queued
          // When queued, start time is set to "now" (or 1 minute ago)
          // If start time is more than 5 minutes in the past, it's likely lapsed (never queued)
          const timeSinceStart = now.getTime() - startTime.getTime();
          const fiveMinutes = 5 * 60 * 1000; // 5 minutes in milliseconds

          if (timeSinceStart > fiveMinutes) {
            // Start time passed more than 5 minutes ago, likely lapsed (never queued)
            lapsed.push(appointment);
          } else {
            // Appointment is currently happening (recently started or queued)
            ongoing.push(appointment);
          }
        } else if (startTime > now) {
          // Appointment is in the future
          upcoming.push(appointment);
        }
      });

    // Sort upcoming by start time (earliest first)
    upcoming.sort(
      (a, b) =>
        new Date(a.appointmentStartTime) - new Date(b.appointmentStartTime)
    );

    // Sort ongoing by start time (earliest first)
    ongoing.sort(
      (a, b) =>
        new Date(a.appointmentStartTime) - new Date(b.appointmentStartTime)
    );

    // Sort finished by end time (most recent first)
    finished.sort(
      (a, b) => new Date(b.appointmentEndTime) - new Date(a.appointmentEndTime)
    );

    // Sort lapsed by start time (most recent first)
    lapsed.sort(
      (a, b) =>
        new Date(b.appointmentStartTime) - new Date(a.appointmentStartTime)
    );

    return { upcoming, ongoing, finished, lapsed };
  }, [appointments]);

  // Format date for display
  const formatDate = (dateString) => {
    if (!dateString) return "N/A";
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  // Format time for display
  const formatTime = (dateString) => {
    if (!dateString) return "N/A";
    const date = new Date(dateString);
    return date.toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });
  };

  // Handle mark as finished
  const handleMarkAsFinished = useCallback(
    async (appointmentId) => {
      try {
        setMarkingAsFinished((prev) => new Set(prev).add(appointmentId));

        // Set the end time to now to move it to finished section
        const now = new Date();
        const result = await updateAppointment(appointmentId, {
          appointmentEndTime: now.toISOString(),
          appointmentStatus: "approved", // Keep as approved
        });

        if (result.success) {
          showSuccess("Appointment marked as done");
          if (onRefresh) {
            onRefresh();
          }
        }
      } catch (error) {
        showError(error.message || "Failed to mark appointment as done");
      } finally {
        setMarkingAsFinished((prev) => {
          const newSet = new Set(prev);
          newSet.delete(appointmentId);
          return newSet;
        });
      }
    },
    [showSuccess, showError, onRefresh]
  );

  // Fetch units on mount
  useEffect(() => {
    const fetchUnits = async () => {
      try {
        const result = await getAllUnits(true);
        if (result.success) {
          setUnits(result.data || []);
        }
      } catch (error) {
        console.error("Error fetching units:", error);
      }
    };
    fetchUnits();
  }, []);

  // Handle queue (move to ongoing)
  const handleQueue = useCallback(
    async (appointment) => {
      try {
        setQueuingAppointments((prev) => new Set(prev).add(appointment.id));

        // Get the original appointment duration
        const originalStartTime = new Date(appointment.appointmentStartTime);
        const originalEndTime = new Date(appointment.appointmentEndTime);
        const durationMs =
          originalEndTime.getTime() - originalStartTime.getTime();

        // Set the start time to now (or slightly before) to move it to ongoing section
        const now = new Date();
        // Set to 1 minute ago to ensure it's categorized as ongoing
        now.setMinutes(now.getMinutes() - 1);

        // Update appointment date to today if it's different
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const appointmentDate = today;

        // Format date as YYYY-MM-DD
        const year = appointmentDate.getFullYear();
        const month = String(appointmentDate.getMonth() + 1).padStart(2, "0");
        const day = String(appointmentDate.getDate()).padStart(2, "0");
        const dateStr = `${year}-${month}-${day}`;

        // Fetch approved appointments for today to find available slot
        let proposedStartTime = new Date(now);
        let proposedEndTime = new Date(
          proposedStartTime.getTime() + durationMs
        );
        let attempts = 0;
        const maxAttempts = 20; // Try up to 20 times (20 hours ahead)

        // Find next available slot
        while (attempts < maxAttempts) {
          try {
            // Check if this time slot conflicts
            const result = await getAllAppointments({
              date: dateStr,
              isDeleted: false,
            });

            if (result.success) {
              const approvedAppointments = (result.data || []).filter(
                (apt) =>
                  apt.appointmentStatus === "approved" &&
                  apt.id !== appointment.id
              );

              // Check if proposed time overlaps with lunch break (12:00 PM - 1:00 PM)
              const lunchStart = new Date(proposedStartTime);
              lunchStart.setHours(12, 0, 0, 0); // 12:00 PM
              const lunchEnd = new Date(proposedStartTime);
              lunchEnd.setHours(13, 0, 0, 0); // 1:00 PM
              const overlapsLunch =
                proposedStartTime < lunchEnd && proposedEndTime > lunchStart;

              // Check for conflicts with existing appointments
              const hasConflict = approvedAppointments.some((apt) => {
                const aptStart = new Date(apt.appointmentStartTime);
                const aptEnd = new Date(apt.appointmentEndTime);

                // Check if there's an overlap
                return proposedStartTime < aptEnd && proposedEndTime > aptStart;
              });

              if (!hasConflict && !overlapsLunch) {
                // No conflict found and doesn't overlap lunch break, use this time slot
                break;
              } else {
                // Find the latest end time of conflicting appointments
                const conflictingAppointments = approvedAppointments.filter(
                  (apt) => {
                    const aptStart = new Date(apt.appointmentStartTime);
                    const aptEnd = new Date(apt.appointmentEndTime);
                    return (
                      proposedStartTime < aptEnd && proposedEndTime > aptStart
                    );
                  }
                );

                if (overlapsLunch) {
                  // If overlaps lunch break, move to 1:00 PM (after lunch)
                  proposedStartTime = new Date(proposedStartTime);
                  proposedStartTime.setHours(13, 0, 0, 0); // 1:00 PM
                  proposedEndTime = new Date(
                    proposedStartTime.getTime() + durationMs
                  );
                } else if (conflictingAppointments.length > 0) {
                  // Move start time to after the latest conflicting appointment
                  const latestEndTime = Math.max(
                    ...conflictingAppointments.map((apt) =>
                      new Date(apt.appointmentEndTime).getTime()
                    )
                  );
                  proposedStartTime = new Date(latestEndTime);
                  // Add 1 minute buffer
                  proposedStartTime.setMinutes(
                    proposedStartTime.getMinutes() + 1
                  );
                  // Check if new time overlaps with lunch break
                  const newLunchStart = new Date(proposedStartTime);
                  newLunchStart.setHours(12, 0, 0, 0);
                  const newLunchEnd = new Date(proposedStartTime);
                  newLunchEnd.setHours(13, 0, 0, 0);
                  if (
                    proposedStartTime < newLunchEnd &&
                    proposedEndTime > newLunchStart
                  ) {
                    // If it would overlap lunch, move to 1:00 PM
                    proposedStartTime = new Date(proposedStartTime);
                    proposedStartTime.setHours(13, 0, 0, 0);
                  }
                  proposedEndTime = new Date(
                    proposedStartTime.getTime() + durationMs
                  );
                } else {
                  // Move to next hour if no specific conflict found
                  proposedStartTime.setHours(proposedStartTime.getHours() + 1);
                  proposedStartTime.setMinutes(0, 0, 0);
                  // Check if new time overlaps with lunch break
                  const newLunchStart = new Date(proposedStartTime);
                  newLunchStart.setHours(12, 0, 0, 0);
                  const newLunchEnd = new Date(proposedStartTime);
                  newLunchEnd.setHours(13, 0, 0, 0);
                  if (
                    proposedStartTime < newLunchEnd &&
                    proposedEndTime > newLunchStart
                  ) {
                    // If it would overlap lunch, move to 1:00 PM
                    proposedStartTime.setHours(13, 0, 0, 0);
                  }
                  proposedEndTime = new Date(
                    proposedStartTime.getTime() + durationMs
                  );
                }
              }
            }
          } catch (error) {
            console.error("Error checking conflicts:", error);
            // If we can't check, just use the proposed time
            break;
          }

          attempts++;
        }

        // Ensure we don't go past 2:00 PM (end of business day) or the original end time
        const endOfDay = new Date(today);
        endOfDay.setHours(14, 0, 0, 0); // 2:00 PM

        // Get the original end time on the same date
        const originalEndOnDate = new Date(today);
        originalEndOnDate.setHours(
          originalEndTime.getHours(),
          originalEndTime.getMinutes(),
          0,
          0
        );

        // Cap at the earlier of: original end time or 2:00 PM
        const maxEndTime =
          originalEndOnDate < endOfDay ? originalEndOnDate : endOfDay;

        if (proposedEndTime > maxEndTime) {
          // Cap the end time
          proposedEndTime = new Date(maxEndTime);
          // Ensure we have at least some duration (minimum 5 minutes)
          const minimumDuration = 5 * 60 * 1000; // 5 minutes minimum
          const adjustedDuration =
            proposedEndTime.getTime() - proposedStartTime.getTime();
          if (adjustedDuration < minimumDuration) {
            // If the remaining time is less than 5 minutes, adjust start time
            proposedStartTime = new Date(
              proposedEndTime.getTime() - minimumDuration
            );
            // But don't go before now
            if (proposedStartTime < now) {
              proposedStartTime = new Date(now);
            }
          }
        }

        const result = await updateAppointment(appointment.id, {
          appointmentDate: dateStr,
          appointmentStartTime: proposedStartTime.toISOString(),
          appointmentEndTime: proposedEndTime.toISOString(),
          appointmentStatus: "approved",
        });

        if (result.success) {
          showSuccess("Appointment queued successfully");
          if (onRefresh) {
            onRefresh();
          }
        }
      } catch (error) {
        showError(error.message || "Failed to queue appointment");
      } finally {
        setQueuingAppointments((prev) => {
          const newSet = new Set(prev);
          newSet.delete(appointment.id);
          return newSet;
        });
      }
    },
    [showSuccess, showError, onRefresh]
  );

  // Fetch appointments for selected date
  const fetchAppointmentsForDate = useCallback(async (date) => {
    if (!date) {
      setAvailableAppointments([]);
      return;
    }

    try {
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
        // Filter only approved appointments
        const approved = (result.data || []).filter(
          (apt) => apt.appointmentStatus === "approved"
        );
        setAvailableAppointments(approved);
      }
    } catch (error) {
      console.error("Error fetching appointments:", error);
      setAvailableAppointments([]);
    }
  }, []);

  // Open reschedule modal
  const openRescheduleModal = useCallback(
    (appointment) => {
      setSelectedAppointment(appointment);
      const appointmentDate = new Date(appointment.appointmentDate);
      appointmentDate.setHours(0, 0, 0, 0);

      const startTime = new Date(appointment.appointmentStartTime);
      const endTime = new Date(appointment.appointmentEndTime);

      // Format time as HH:MM
      const formatTimeForInput = (date) => {
        const hours = String(date.getHours()).padStart(2, "0");
        const minutes = String(date.getMinutes()).padStart(2, "0");
        return `${hours}:${minutes}`;
      };

      setRescheduleData({
        appointmentDate: appointmentDate,
        startTime: formatTimeForInput(startTime),
        endTime: formatTimeForInput(endTime),
        unitId: appointment.unitId || "",
      });
      setRescheduleErrors({});
      setShowRescheduleModal(true);

      // Fetch appointments for the selected date
      fetchAppointmentsForDate(appointmentDate);
    },
    [fetchAppointmentsForDate]
  );

  // Handle reschedule
  const handleReschedule = useCallback(async () => {
    if (!selectedAppointment) return;

    // Validate form
    const errors = {};
    if (!rescheduleData.appointmentDate) {
      errors.appointmentDate = "Appointment date is required";
    }
    if (!rescheduleData.startTime) {
      errors.startTime = "Start time is required";
    }
    if (!rescheduleData.endTime) {
      errors.endTime = "End time is required";
    }
    if (!rescheduleData.unitId) {
      errors.unitId = "Unit is required";
    }

    // Validate time range and lunch break
    if (rescheduleData.startTime && rescheduleData.endTime) {
      const [startHours, startMinutes] = rescheduleData.startTime
        .split(":")
        .map(Number);
      const [endHours, endMinutes] = rescheduleData.endTime
        .split(":")
        .map(Number);
      const startTotal = startHours * 60 + startMinutes;
      const endTotal = endHours * 60 + endMinutes;

      if (endTotal <= startTotal) {
        errors.endTime = "End time must be after start time";
      }

      // Check if appointment overlaps with lunch break (12:00 PM - 1:00 PM)
      const lunchStart = 12 * 60; // 12:00 PM in minutes
      const lunchEnd = 13 * 60; // 1:00 PM in minutes
      if (
        (startTotal < lunchEnd && endTotal > lunchStart) ||
        (startTotal >= lunchStart && startTotal < lunchEnd) ||
        (endTotal > lunchStart && endTotal <= lunchEnd)
      ) {
        errors.startTime =
          "Appointments cannot be scheduled during lunch break (12:00 PM - 1:00 PM)";
        errors.endTime =
          "Appointments cannot be scheduled during lunch break (12:00 PM - 1:00 PM)";
      }
    }

    if (Object.keys(errors).length > 0) {
      setRescheduleErrors(errors);
      return;
    }

    try {
      setRescheduleLoading(true);

      // Combine date and time
      const appointmentDate = new Date(rescheduleData.appointmentDate);
      const [startHours, startMinutes] = rescheduleData.startTime
        .split(":")
        .map(Number);
      const [endHours, endMinutes] = rescheduleData.endTime
        .split(":")
        .map(Number);

      const startTime = new Date(appointmentDate);
      startTime.setHours(startHours, startMinutes, 0, 0);

      const endTime = new Date(appointmentDate);
      endTime.setHours(endHours, endMinutes, 0, 0);

      // Format date as YYYY-MM-DD for API
      const year = appointmentDate.getFullYear();
      const month = String(appointmentDate.getMonth() + 1).padStart(2, "0");
      const day = String(appointmentDate.getDate()).padStart(2, "0");
      const dateStr = `${year}-${month}-${day}`;

      const result = await updateAppointment(selectedAppointment.id, {
        appointmentDate: dateStr,
        appointmentStartTime: startTime.toISOString(),
        appointmentEndTime: endTime.toISOString(),
        unitId: parseInt(rescheduleData.unitId),
        appointmentStatus:
          selectedAppointment.appointmentStatus === "rejected"
            ? "approved"
            : selectedAppointment.appointmentStatus,
      });

      if (result.success) {
        showSuccess("Appointment rescheduled successfully");
        setShowRescheduleModal(false);
        setSelectedAppointment(null);
        if (onRefresh) {
          onRefresh();
        }
      }
    } catch (error) {
      showError(error.message || "Failed to reschedule appointment");
    } finally {
      setRescheduleLoading(false);
    }
  }, [selectedAppointment, rescheduleData, showSuccess, showError, onRefresh]);

  // Toggle appointment details expansion
  const toggleAppointmentDetails = useCallback((appointmentId) => {
    setExpandedAppointments((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(appointmentId)) {
        newSet.delete(appointmentId);
      } else {
        newSet.add(appointmentId);
      }
      return newSet;
    });
  }, []);

  // Schedule Card Component
  const ScheduleCard = ({ appointment, variant = "default" }) => {
    const cardVariants = {
      upcoming: "border-l-4 border-blue-500 bg-blue-50/50",
      ongoing: "border-l-4 border-yellow-500 bg-yellow-50/50",
      finished: "border-l-4 border-green-500 bg-green-50/50",
      lapsed: "border-l-4 border-red-500 bg-red-50/50",
    };
    const isMarking = markingAsFinished.has(appointment.id);
    const isQueuing = queuingAppointments.has(appointment.id);
    const isExpanded = expandedAppointments.has(appointment.id);
    const ChevronIcon = isExpanded ? ChevronDown : ChevronRight;

    return (
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2 }}
        className={`bg-white rounded-lg shadow-sm p-4 sm:p-5 border border-gray-200 ${cardVariants[variant]} hover:shadow-md transition-shadow`}
      >
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
          {/* Left Section - Main Info */}
          <div className="flex-1 min-w-0">
            <div className="flex items-start gap-3">
              <div className="flex-shrink-0 mt-1">
                <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-purple-100 flex items-center justify-center">
                  <Calendar className="w-5 h-5 sm:w-6 sm:h-6 text-purple-600" />
                </div>
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="text-sm sm:text-base font-semibold text-gray-900 mb-1 truncate">
                  {appointment.fullName ||
                    appointment.user?.fullName ||
                    appointment.user?.email ||
                    "N/A"}
                </h3>
                {appointment.user?.email && appointment.fullName && (
                  <p className="text-xs sm:text-sm text-gray-500 mb-2 truncate">
                    {appointment.user.email}
                  </p>
                )}
                <div className="flex flex-wrap items-center gap-3 sm:gap-4 text-xs sm:text-sm text-gray-600">
                  <div className="flex items-center gap-1.5">
                    <Building2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-gray-400 flex-shrink-0" />
                    <span className="truncate">
                      {appointment.unit?.name || "N/A"}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-gray-400 flex-shrink-0" />
                    <span>{formatDate(appointment.appointmentDate)}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-gray-400 flex-shrink-0" />
                    <span>
                      {formatTime(appointment.appointmentStartTime)} -{" "}
                      {formatTime(appointment.appointmentEndTime)}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right Section - Status Badge, Actions, and Chevron */}
          <div className="flex-shrink-0 flex flex-col items-end gap-2">
            <div className="flex items-center gap-2">
              {variant === "ongoing" && (
                <>
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
                    <span className="w-2 h-2 bg-yellow-500 rounded-full animate-pulse"></span>
                    Ongoing
                  </span>
                  <button
                    onClick={() => handleMarkAsFinished(appointment.id)}
                    disabled={isMarking}
                    className="group relative flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-green-700 bg-green-50 rounded-lg hover:bg-green-100 transition-colors disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
                    title="Set as Finished / Mark as Done"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Mark as Done</span>
                    {/* Tooltip */}
                    <span className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-2 py-1 text-xs text-white bg-gray-900 rounded opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-10">
                      Set as Finished / Mark as Done
                    </span>
                  </button>
                </>
              )}
              {variant === "upcoming" && (
                <>
                  <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                    Upcoming
                  </span>
                  <button
                    onClick={() => handleQueue(appointment)}
                    disabled={isQueuing}
                    className="group relative flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 rounded-lg hover:bg-blue-100 transition-colors disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
                    title="Queue Appointment"
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Queue</span>
                    {/* Tooltip */}
                    <span className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-2 py-1 text-xs text-white bg-gray-900 rounded opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-10">
                      Queue Appointment
                    </span>
                  </button>
                  <button
                    onClick={() => openRescheduleModal(appointment)}
                    className="group relative flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-purple-700 bg-purple-50 rounded-lg hover:bg-purple-100 transition-colors whitespace-nowrap"
                    title="Reschedule Appointment"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Reschedule</span>
                    {/* Tooltip */}
                    <span className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-2 py-1 text-xs text-white bg-gray-900 rounded opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-10">
                      Reschedule Appointment
                    </span>
                  </button>
                </>
              )}
              {variant === "finished" && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                  <CheckCircle className="w-3 h-3" />
                  Finished
                </span>
              )}
              {variant === "lapsed" && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-red-100 text-red-800">
                  Lapsed
                </span>
              )}
              {/* Chevron Button */}
              <button
                onClick={() => toggleAppointmentDetails(appointment.id)}
                className="p-1.5 hover:bg-gray-100 rounded-lg transition-colors flex-shrink-0"
                title="View details"
                aria-label="Toggle appointment details"
              >
                <motion.div
                  animate={{ rotate: isExpanded ? 90 : 0 }}
                  transition={{ duration: 0.2 }}
                >
                  <ChevronIcon className="w-4 h-4 sm:w-5 sm:h-5 text-gray-600" />
                </motion.div>
              </button>
            </div>
          </div>
        </div>

        {/* Expanded Details Section */}
        <AnimatePresence>
          {isExpanded && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.2 }}
              className="overflow-hidden"
            >
              <div className="mt-4 pt-4 border-t border-gray-200">
                <h4 className="text-sm sm:text-base font-semibold text-gray-800 mb-3 sm:mb-4">
                  Appointment Details
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
                  {/* Name */}
                  <div className="flex items-start gap-2">
                    <User className="w-4 h-4 sm:w-5 sm:h-5 text-purple-600 flex-shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <p className="text-xs text-gray-500 mb-0.5">Full Name</p>
                      <p className="text-sm font-medium text-gray-900 truncate">
                        {appointment.fullName ||
                          appointment.user?.fullName ||
                          "N/A"}
                      </p>
                    </div>
                  </div>

                  {/* Email */}
                  {appointment.user?.email && (
                    <div className="flex items-start gap-2">
                      <Mail className="w-4 h-4 sm:w-5 sm:h-5 text-purple-600 flex-shrink-0 mt-0.5" />
                      <div className="min-w-0">
                        <p className="text-xs text-gray-500 mb-0.5">Email</p>
                        <p className="text-sm font-medium text-gray-900 truncate">
                          {appointment.user.email}
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Unit */}
                  <div className="flex items-start gap-2">
                    <Building2 className="w-4 h-4 sm:w-5 sm:h-5 text-purple-600 flex-shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <p className="text-xs text-gray-500 mb-0.5">Unit</p>
                      <p className="text-sm font-medium text-gray-900 truncate">
                        {appointment.unit?.name || "N/A"}
                      </p>
                    </div>
                  </div>

                  {/* Date */}
                  <div className="flex items-start gap-2">
                    <Calendar className="w-4 h-4 sm:w-5 sm:h-5 text-purple-600 flex-shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <p className="text-xs text-gray-500 mb-0.5">Date</p>
                      <p className="text-sm font-medium text-gray-900">
                        {formatDate(appointment.appointmentDate)}
                      </p>
                    </div>
                  </div>

                  {/* Start Time */}
                  <div className="flex items-start gap-2">
                    <Clock className="w-4 h-4 sm:w-5 sm:h-5 text-purple-600 flex-shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <p className="text-xs text-gray-500 mb-0.5">Start Time</p>
                      <p className="text-sm font-medium text-gray-900">
                        {formatTime(appointment.appointmentStartTime)}
                      </p>
                    </div>
                  </div>

                  {/* End Time */}
                  <div className="flex items-start gap-2">
                    <Clock className="w-4 h-4 sm:w-5 sm:h-5 text-purple-600 flex-shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <p className="text-xs text-gray-500 mb-0.5">End Time</p>
                      <p className="text-sm font-medium text-gray-900">
                        {formatTime(appointment.appointmentEndTime)}
                      </p>
                    </div>
                  </div>

                  {/* Agenda/Particulars */}
                  <div className="flex items-start gap-2 sm:col-span-2 lg:col-span-3">
                    <FileText className="w-4 h-4 sm:w-5 sm:h-5 text-purple-600 flex-shrink-0 mt-0.5" />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs text-gray-500 mb-0.5">
                        Agenda/Particulars
                      </p>
                      <p className="text-sm font-medium text-gray-900 whitespace-pre-wrap break-words">
                        {appointment.agenda || "N/A"}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    );
  };

  // Toggle section
  const toggleSection = (section) => {
    setOpenSections((prev) => ({
      ...prev,
      [section]: !prev[section],
    }));
  };

  // Section Component (Accordion)
  const ScheduleSection = ({
    title,
    schedules,
    variant,
    icon: Icon,
    sectionKey,
  }) => {
    const isOpen = openSections[sectionKey];

    return (
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
        {/* Accordion Header */}
        <button
          onClick={() => toggleSection(sectionKey)}
          className="w-full flex items-center gap-3 p-4 sm:p-5 hover:bg-gray-50 transition-colors"
        >
          <div
            className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 ${
              variant === "upcoming"
                ? "bg-blue-100"
                : variant === "ongoing"
                ? "bg-yellow-100"
                : variant === "finished"
                ? "bg-green-100"
                : "bg-red-100"
            }`}
          >
            <Icon
              className={`w-5 h-5 ${
                variant === "upcoming"
                  ? "text-blue-600"
                  : variant === "ongoing"
                  ? "text-yellow-600"
                  : variant === "finished"
                  ? "text-green-600"
                  : "text-red-600"
              }`}
            />
          </div>
          <h2 className="text-base sm:text-lg md:text-xl font-bold text-gray-800 text-left flex-1">
            {title}
          </h2>
          <span
            className={`px-2.5 py-1 rounded-full text-xs sm:text-sm font-semibold ${
              variant === "upcoming"
                ? "bg-blue-100 text-blue-800"
                : variant === "ongoing"
                ? "bg-yellow-100 text-yellow-800"
                : variant === "finished"
                ? "bg-green-100 text-green-800"
                : "bg-red-100 text-red-800"
            }`}
          >
            {schedules.length}
          </span>
          <motion.div
            animate={{ rotate: isOpen ? 180 : 0 }}
            transition={{ duration: 0.2 }}
            className="ml-2 flex-shrink-0"
          >
            <ChevronDown className="w-5 h-5 text-gray-500" />
          </motion.div>
        </button>

        {/* Accordion Content */}
        <AnimatePresence>
          {isOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.3, ease: "easeInOut" }}
              className="overflow-hidden"
            >
              <div className="p-4 sm:p-5 pt-0">
                {schedules.length === 0 ? (
                  <p className="text-sm sm:text-base text-gray-500 text-center py-8">
                    No {title.toLowerCase()} schedules
                  </p>
                ) : (
                  <div className="space-y-3 sm:space-y-4">
                    {schedules.map((appointment) => (
                      <ScheduleCard
                        key={appointment.id}
                        appointment={appointment}
                        variant={variant}
                      />
                    ))}
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    );
  };

  if (loading) {
    return (
      <div className="bg-white rounded-lg shadow p-6 sm:p-8">
        <div className="flex flex-col items-center justify-center py-12">
          <div className="loading loading-spinner loading-lg text-purple-600"></div>
          <p className="mt-4 text-sm sm:text-base text-gray-500">
            Loading schedules...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3 sm:space-y-4">
      {/* Upcoming Schedules */}
      <ScheduleSection
        title="Upcoming Schedules"
        schedules={categorizedSchedules.upcoming}
        variant="upcoming"
        icon={Calendar}
        sectionKey="upcoming"
      />

      {/* Ongoing Schedules */}
      <ScheduleSection
        title="Ongoing Schedules"
        schedules={categorizedSchedules.ongoing}
        variant="ongoing"
        icon={Clock}
        sectionKey="ongoing"
      />

      {/* Finished Schedules */}
      <ScheduleSection
        title="Finished Schedules"
        schedules={categorizedSchedules.finished}
        variant="finished"
        icon={CheckCircle}
        sectionKey="finished"
      />

      {/* Lapsed Schedules */}
      <ScheduleSection
        title="Lapsed Schedules"
        schedules={categorizedSchedules.lapsed}
        variant="lapsed"
        icon={X}
        sectionKey="lapsed"
      />

      {/* Reschedule Modal */}
      <AnimatePresence>
        {showRescheduleModal && selectedAppointment && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 backdrop-blur-sm"
            onClick={() => setShowRescheduleModal(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              transition={{ duration: 0.3 }}
              className="relative z-50 bg-white rounded-lg shadow-xl w-full max-w-2xl mx-auto max-h-[90vh] overflow-hidden flex flex-col"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Header */}
              <div className="bg-gradient-to-r from-purple-600 to-purple-700 p-4 md:p-6 text-white flex items-center justify-between flex-shrink-0">
                <div>
                  <h2 className="text-lg md:text-xl font-bold">
                    Reschedule Appointment
                  </h2>
                  <p className="text-purple-100 text-xs md:text-sm mt-1">
                    Emergency Rescheduling
                  </p>
                </div>
                <button
                  onClick={() => setShowRescheduleModal(false)}
                  className="p-1.5 md:p-2 hover:bg-purple-800 rounded-lg transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Form Content */}
              <div className="flex-1 overflow-y-auto p-4 md:p-6">
                {/* Current Appointment Info */}
                <div className="bg-gray-50 rounded-lg p-4 mb-4">
                  <h3 className="text-sm font-semibold text-gray-700 mb-2">
                    Current Appointment
                  </h3>
                  <div className="space-y-1 text-sm text-gray-600">
                    <p>
                      <span className="font-medium">Client:</span>{" "}
                      {selectedAppointment.fullName ||
                        selectedAppointment.user?.fullName ||
                        selectedAppointment.user?.email ||
                        "Guest"}
                    </p>
                    <p>
                      <span className="font-medium">Date:</span>{" "}
                      {formatDate(selectedAppointment.appointmentDate)}
                    </p>
                    <p>
                      <span className="font-medium">Time:</span>{" "}
                      {formatTime(selectedAppointment.appointmentStartTime)} -{" "}
                      {formatTime(selectedAppointment.appointmentEndTime)}
                    </p>
                    <p>
                      <span className="font-medium">Unit:</span>{" "}
                      {selectedAppointment.unit?.name || "N/A"}
                    </p>
                  </div>
                </div>

                <div className="space-y-4">
                  {/* Appointment Date */}
                  <div>
                    <Label className="block text-sm font-medium text-gray-700 mb-1.5">
                      Appointment Date <span className="text-red-500">*</span>
                    </Label>
                    <input
                      type="date"
                      value={
                        rescheduleData.appointmentDate
                          ? new Date(rescheduleData.appointmentDate)
                              .toISOString()
                              .split("T")[0]
                          : ""
                      }
                      onChange={(e) => {
                        const selectedDate = e.target.value
                          ? new Date(e.target.value)
                          : null;
                        if (selectedDate) {
                          selectedDate.setHours(0, 0, 0, 0);
                        }
                        setRescheduleData({
                          ...rescheduleData,
                          appointmentDate: selectedDate,
                        });
                        if (rescheduleErrors.appointmentDate) {
                          setRescheduleErrors({
                            ...rescheduleErrors,
                            appointmentDate: "",
                          });
                        }
                        if (selectedDate) {
                          fetchAppointmentsForDate(selectedDate);
                        }
                      }}
                      className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent ${
                        rescheduleErrors.appointmentDate
                          ? "border-red-500"
                          : "border-gray-300"
                      }`}
                    />
                    {rescheduleErrors.appointmentDate && (
                      <p className="text-red-500 text-xs mt-1">
                        {rescheduleErrors.appointmentDate}
                      </p>
                    )}
                  </div>

                  {/* Unit */}
                  <div>
                    <Label className="block text-sm font-medium text-gray-700 mb-1.5">
                      Unit <span className="text-red-500">*</span>
                    </Label>
                    <Select
                      value={rescheduleData.unitId}
                      onChange={(e) => {
                        setRescheduleData({
                          ...rescheduleData,
                          unitId: e.target.value,
                        });
                        if (rescheduleErrors.unitId) {
                          setRescheduleErrors({
                            ...rescheduleErrors,
                            unitId: "",
                          });
                        }
                      }}
                      className={
                        rescheduleErrors.unitId
                          ? "border-red-500"
                          : "border-gray-300"
                      }
                    >
                      <option value="">Select a unit</option>
                      {units.map((unit) => (
                        <option key={unit.id} value={unit.id}>
                          {unit.name}
                        </option>
                      ))}
                    </Select>
                    {rescheduleErrors.unitId && (
                      <p className="text-red-500 text-xs mt-1">
                        {rescheduleErrors.unitId}
                      </p>
                    )}
                  </div>

                  {/* Time Range */}
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label className="block text-sm font-medium text-gray-700 mb-1.5">
                        Start Time <span className="text-red-500">*</span>
                      </Label>
                      <input
                        type="time"
                        value={rescheduleData.startTime}
                        onChange={(e) => {
                          setRescheduleData({
                            ...rescheduleData,
                            startTime: e.target.value,
                          });
                          if (rescheduleErrors.startTime) {
                            setRescheduleErrors({
                              ...rescheduleErrors,
                              startTime: "",
                            });
                          }
                        }}
                        className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent ${
                          rescheduleErrors.startTime
                            ? "border-red-500"
                            : "border-gray-300"
                        }`}
                      />
                      {rescheduleErrors.startTime && (
                        <p className="text-red-500 text-xs mt-1">
                          {rescheduleErrors.startTime}
                        </p>
                      )}
                    </div>
                    <div>
                      <Label className="block text-sm font-medium text-gray-700 mb-1.5">
                        End Time <span className="text-red-500">*</span>
                      </Label>
                      <input
                        type="time"
                        value={rescheduleData.endTime}
                        onChange={(e) => {
                          setRescheduleData({
                            ...rescheduleData,
                            endTime: e.target.value,
                          });
                          if (rescheduleErrors.endTime) {
                            setRescheduleErrors({
                              ...rescheduleErrors,
                              endTime: "",
                            });
                          }
                        }}
                        className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent ${
                          rescheduleErrors.endTime
                            ? "border-red-500"
                            : "border-gray-300"
                        }`}
                      />
                      {rescheduleErrors.endTime && (
                        <p className="text-red-500 text-xs mt-1">
                          {rescheduleErrors.endTime}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Available Appointments for Selected Date */}
                  {rescheduleData.appointmentDate &&
                    availableAppointments.length > 0 && (
                      <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                        <p className="text-xs font-medium text-blue-800 mb-2">
                          Approved Appointments on{" "}
                          {formatDate(rescheduleData.appointmentDate)}:
                        </p>
                        <div className="space-y-1">
                          {availableAppointments.map((apt) => (
                            <div
                              key={apt.id}
                              className="text-xs text-blue-700 flex items-center gap-2"
                            >
                              <Clock className="w-3 h-3" />
                              <span>
                                {formatTime(apt.appointmentStartTime)} -{" "}
                                {formatTime(apt.appointmentEndTime)}
                              </span>
                              <span className="text-blue-600">
                                ({apt.unit?.name || "N/A"})
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                </div>
              </div>

              {/* Footer */}
              <div className="px-4 md:px-6 py-4 border-t border-gray-200 flex justify-end gap-3 flex-shrink-0">
                <button
                  onClick={() => {
                    setShowRescheduleModal(false);
                    setSelectedAppointment(null);
                    setRescheduleData({
                      appointmentDate: null,
                      startTime: "",
                      endTime: "",
                      unitId: "",
                    });
                    setRescheduleErrors({});
                  }}
                  className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleReschedule}
                  disabled={rescheduleLoading}
                  className="px-4 py-2 text-sm font-medium text-white bg-purple-600 rounded-lg hover:bg-purple-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                >
                  {rescheduleLoading ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                      Rescheduling...
                    </>
                  ) : (
                    <>
                      <RefreshCw className="w-4 h-4" />
                      Reschedule
                    </>
                  )}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
