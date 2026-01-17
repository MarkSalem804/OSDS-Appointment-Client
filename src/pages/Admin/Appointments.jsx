import { useState, useEffect, useCallback, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  CheckCircle,
  XCircle,
  Calendar,
  RefreshCw,
  Clock,
  X,
  Check,
  ChevronDown,
  ChevronRight,
  Building2,
  User,
  Mail,
  FileText,
} from "lucide-react";
import {
  getAllAppointments,
  updateAppointment,
} from "../../services/appointment-service";
import { getAllUnits } from "../../services/unit-service";
import { getAllBusyDays } from "../../services/busy-day-service";
import { getBusyTimeSlotsForDate } from "../../services/busy-time-slot-service";
import { useToast } from "../../contexts/ToastContext";
import DatepickerComponent from "../../components/Datepicker";
import DropdownComponent from "../../components/Dropdown";
import DataTable from "../../components/DataTable";
import depedLogo from "../../assets/deped_logo.png";

export default function Appointments({
  appointments: initialAppointments = [],
  onRefresh,
}) {
  const { showSuccess, showError } = useToast();
  const [appointments, setAppointments] = useState(initialAppointments);
  const [units, setUnits] = useState([]);
  const [loading, setLoading] = useState(false);
  const [statusFilter, setStatusFilter] = useState("all"); // all, pending, approved, rejected
  const [showRescheduleModal, setShowRescheduleModal] = useState(false);
  const [selectedAppointment, setSelectedAppointment] = useState(null);
  const [rescheduleData, setRescheduleData] = useState({
    appointmentDate: null,
    startTime: "",
    endTime: "",
    unitId: "",
  });
  const [rescheduleErrors, setRescheduleErrors] = useState({});
  const [rescheduleLoading, setRescheduleLoading] = useState(false);
  const [availableAppointments, setAvailableAppointments] = useState([]);
  const [appointmentsLoading, setAppointmentsLoading] = useState(false);
  const [expandedAppointments, setExpandedAppointments] = useState(new Set());
  const [busyDays, setBusyDays] = useState(new Set());
  const [busyTimeSlots, setBusyTimeSlots] = useState([]);

  // Fetch busy days on mount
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

  // Update appointments when initialAppointments changes
  useEffect(() => {
    setAppointments(initialAppointments);
  }, [initialAppointments]);

  // Filter appointments based on status (search is handled by DataTable)
  const filteredAppointments = useMemo(() => {
    if (statusFilter === "all") return appointments;
    return appointments.filter((apt) => apt.appointmentStatus === statusFilter);
  }, [appointments, statusFilter]);

  // Format date for display
  const formatDate = useCallback((dateString) => {
    if (!dateString) return "N/A";
    const date = new Date(dateString);
    // Use UTC methods to avoid timezone shifts for date-only values
    // If the date string is in YYYY-MM-DD format, extract components directly
    if (
      typeof dateString === "string" &&
      dateString.match(/^\d{4}-\d{2}-\d{2}/)
    ) {
      const [year, month, day] = dateString.split("T")[0].split("-");
      return new Date(
        parseInt(year),
        parseInt(month) - 1,
        parseInt(day)
      ).toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
      });
    }
    // For DateTime values, use local date components to avoid timezone issues
    const year = date.getFullYear();
    const month = date.getMonth();
    const day = date.getDate();
    return new Date(year, month, day).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  }, []);

  // Format time for display
  const formatTime = useCallback((dateString) => {
    if (!dateString) return "N/A";
    const date = new Date(dateString);
    return date.toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });
  }, []);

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

  // Get status badge with accordion functionality
  const getStatusBadge = useCallback(
    (status, appointment) => {
      const isExpanded = expandedAppointments.has(appointment.id);
      const ChevronIcon = isExpanded ? ChevronDown : ChevronRight;

      const badges = {
        pending: (
          <button
            onClick={(e) => {
              e.stopPropagation();
              toggleAppointmentDetails(appointment.id);
            }}
            className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800 hover:bg-yellow-200 transition-colors cursor-pointer"
            title="Click to view details"
          >
            <ChevronIcon className="w-3 h-3" />
            Pending
          </button>
        ),
        approved: (
          <button
            onClick={(e) => {
              e.stopPropagation();
              toggleAppointmentDetails(appointment.id);
            }}
            className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800 hover:bg-green-200 transition-colors cursor-pointer"
            title="Click to view details"
          >
            <ChevronIcon className="w-3 h-3" />
            Approved
          </button>
        ),
        rejected: (
          <button
            onClick={(e) => {
              e.stopPropagation();
              toggleAppointmentDetails(appointment.id);
            }}
            className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800 hover:bg-red-200 transition-colors cursor-pointer"
            title="Click to view details"
          >
            <ChevronIcon className="w-3 h-3" />
            Rejected
          </button>
        ),
      };
      return badges[status] || badges.pending;
    },
    [expandedAppointments, toggleAppointmentDetails]
  );

  // Handle approve
  const handleApprove = useCallback(
    async (appointmentId) => {
      try {
        setLoading(true);
        const result = await updateAppointment(appointmentId, {
          appointmentStatus: "approved",
        });

        if (result.success) {
          showSuccess("Appointment approved successfully");
          // Update local state
          setAppointments((prev) =>
            prev.map((apt) =>
              apt.id === appointmentId
                ? { ...apt, appointmentStatus: "approved" }
                : apt
            )
          );
          // Refresh parent if callback provided
          if (onRefresh) {
            onRefresh();
          }
        }
      } catch (error) {
        showError(error.message || "Failed to approve appointment");
      } finally {
        setLoading(false);
      }
    },
    [showSuccess, showError, onRefresh]
  );

  // Handle reject
  const handleReject = useCallback(
    async (appointmentId) => {
      try {
        setLoading(true);
        const result = await updateAppointment(appointmentId, {
          appointmentStatus: "rejected",
        });

        if (result.success) {
          showSuccess("Appointment rejected successfully");
          // Update local state
          setAppointments((prev) =>
            prev.map((apt) =>
              apt.id === appointmentId
                ? { ...apt, appointmentStatus: "rejected" }
                : apt
            )
          );
          // Refresh parent if callback provided
          if (onRefresh) {
            onRefresh();
          }
        }
      } catch (error) {
        showError(error.message || "Failed to reject appointment");
      } finally {
        setLoading(false);
      }
    },
    [showSuccess, showError, onRefresh]
  );

  // Fetch appointments for selected date
  const fetchAppointmentsForDate = useCallback(async (date) => {
    if (!date) {
      setAvailableAppointments([]);
      setBusyTimeSlots([]);
      return;
    }

    try {
      setAppointmentsLoading(true);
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

      // Fetch busy time slots for the selected date
      try {
        const slots = await getBusyTimeSlotsForDate(date);
        setBusyTimeSlots(slots || []);
      } catch (error) {
        console.error("Error fetching busy time slots:", error);
        setBusyTimeSlots([]);
      }
    } catch (error) {
      console.error("Error fetching appointments:", error);
      setAvailableAppointments([]);
      setBusyTimeSlots([]);
    } finally {
      setAppointmentsLoading(false);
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
        unitId: appointment.unitId?.toString() || "",
      });
      setRescheduleErrors({});
      setShowRescheduleModal(true);
      // Fetch appointments for the initial date
      fetchAppointmentsForDate(appointmentDate);
    },
    [fetchAppointmentsForDate]
  );

  // Handle reschedule
  const handleReschedule = async () => {
    // Validate form
    const errors = {};
    if (!rescheduleData.appointmentDate) {
      errors.appointmentDate = "Date is required";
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

    // Validate time range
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

      // Format dates and times for API
      const selectedDate = new Date(rescheduleData.appointmentDate);
      const year = selectedDate.getFullYear();
      const month = selectedDate.getMonth();
      const day = selectedDate.getDate();

      // appointmentDate is sent as a YYYY-MM-DD string
      const appointmentDateStr = `${year}-${String(month + 1).padStart(
        2,
        "0"
      )}-${String(day).padStart(2, "0")}`;

      // Combine date with time for start and end times
      const [startHours, startMinutes] = rescheduleData.startTime.split(":");
      const startTime = new Date(
        year,
        month,
        day,
        parseInt(startHours),
        parseInt(startMinutes),
        0,
        0
      );

      const [endHours, endMinutes] = rescheduleData.endTime.split(":");
      const endTime = new Date(
        year,
        month,
        day,
        parseInt(endHours),
        parseInt(endMinutes),
        0,
        0
      );

      // If appointment was rejected, automatically change status to approved when rescheduling
      const newStatus =
        selectedAppointment.appointmentStatus === "rejected"
          ? "approved"
          : selectedAppointment.appointmentStatus;

      const result = await updateAppointment(selectedAppointment.id, {
        appointmentDate: appointmentDateStr,
        appointmentStartTime: startTime.toISOString(),
        appointmentEndTime: endTime.toISOString(),
        unitId: parseInt(rescheduleData.unitId),
        appointmentStatus: newStatus,
      });

      if (result.success) {
        showSuccess("Appointment rescheduled successfully");
        setShowRescheduleModal(false);
        // Update local state
        setAppointments((prev) =>
          prev.map((apt) =>
            apt.id === selectedAppointment.id
              ? {
                  ...apt,
                  appointmentDate: appointmentDateStr,
                  appointmentStartTime: startTime.toISOString(),
                  appointmentEndTime: endTime.toISOString(),
                  unitId: parseInt(rescheduleData.unitId),
                  appointmentStatus: newStatus,
                  unit: units.find(
                    (u) => u.id === parseInt(rescheduleData.unitId)
                  ),
                }
              : apt
          )
        );
        // Refresh parent if callback provided
        if (onRefresh) {
          onRefresh();
        }
      }
    } catch (error) {
      showError(error.message || "Failed to reschedule appointment");
    } finally {
      setRescheduleLoading(false);
    }
  };

  // Get unit options for dropdown
  const unitOptions = units.map((unit) => ({
    label: unit.name,
    value: unit.id.toString(),
  }));

  // Get selected unit name
  const selectedUnitName = useMemo(() => {
    if (!rescheduleData.unitId) return "Select Unit";
    const unit = units.find((u) => u.id.toString() === rescheduleData.unitId);
    return unit ? unit.name : "Select Unit";
  }, [rescheduleData.unitId, units]);

  // Render actions for each row
  const renderActions = useCallback(
    (appointment) => (
      <div className="flex items-center gap-1 sm:gap-2 justify-end flex-wrap">
        {appointment.appointmentStatus === "pending" && (
          <>
            <button
              onClick={() => handleApprove(appointment.id)}
              disabled={loading}
              className="flex items-center gap-1 px-2 sm:px-3 py-1.5 text-xs font-medium text-green-700 bg-green-50 rounded-lg hover:bg-green-100 transition-colors disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
              title="Approve"
            >
              <CheckCircle className="w-3 h-3 sm:w-4 sm:h-4" />
              <span className="hidden sm:inline">Approve</span>
            </button>
            <button
              onClick={() => handleReject(appointment.id)}
              disabled={loading}
              className="flex items-center gap-1 px-2 sm:px-3 py-1.5 text-xs font-medium text-red-700 bg-red-50 rounded-lg hover:bg-red-100 transition-colors disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
              title="Reject"
            >
              <XCircle className="w-3 h-3 sm:w-4 sm:h-4" />
              <span className="hidden sm:inline">Reject</span>
            </button>
          </>
        )}
        <button
          onClick={() => openRescheduleModal(appointment)}
          disabled={loading || rescheduleLoading}
          className="flex items-center gap-1 px-2 sm:px-3 py-1.5 text-xs font-medium text-purple-700 bg-purple-50 rounded-lg hover:bg-purple-100 transition-colors disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
          title="Reschedule"
        >
          <Calendar className="w-3 h-3 sm:w-4 sm:h-4" />
          <span className="hidden sm:inline">Reschedule</span>
        </button>
      </div>
    ),
    [
      loading,
      rescheduleLoading,
      handleApprove,
      handleReject,
      openRescheduleModal,
    ]
  );

  // Define table columns
  const columns = useMemo(
    () => [
      {
        id: "actions",
        label: "Actions",
        accessor: () => "",
        render: (row) => renderActions(row),
        sortable: false,
      },
      {
        id: "status",
        label: "Status",
        accessor: (row) => row.appointmentStatus,
        render: (row) => getStatusBadge(row.appointmentStatus, row),
      },
      {
        id: "name",
        label: "Name",
        accessor: (row) =>
          row.fullName || row.user?.fullName || row.user?.email || "N/A",
        render: (row) => (
          <div className="flex flex-col">
            <span className="text-sm font-medium text-gray-900">
              {row.fullName || row.user?.fullName || row.user?.email || "N/A"}
            </span>
            {row.user?.email && row.fullName && (
              <span className="text-xs text-gray-500">{row.user.email}</span>
            )}
          </div>
        ),
      },
      {
        id: "unit",
        label: "Unit",
        accessor: (row) => row.unit?.name || "N/A",
      },
      {
        id: "date",
        label: "Date",
        accessor: (row) => row.appointmentDate,
        render: (row) => formatDate(row.appointmentDate),
      },
      {
        id: "time",
        label: "Time",
        accessor: (row) => row.appointmentStartTime,
        render: (row) => (
          <div className="flex items-center gap-1">
            <Clock className="w-4 h-4 text-gray-400" />
            <span className="text-sm">
              {formatTime(row.appointmentStartTime)} -{" "}
              {formatTime(row.appointmentEndTime)}
            </span>
          </div>
        ),
      },
      {
        id: "agenda",
        label: "Agenda",
        accessor: (row) => row.agenda || "N/A",
        render: (row) => (
          <div className="max-w-xs">
            <p
              className="text-sm text-gray-700 truncate"
              title={row.agenda || "N/A"}
            >
              {row.agenda || "N/A"}
            </p>
          </div>
        ),
      },
    ],
    [renderActions, getStatusBadge, formatDate, formatTime]
  );

  // Render appointment details
  const renderAppointmentDetails = useCallback(
    (appointment) => {
      return (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: "auto" }}
          exit={{ opacity: 0, height: 0 }}
          transition={{ duration: 0.2 }}
          className="bg-white border border-gray-200 rounded-lg p-4 sm:p-5 shadow-sm"
        >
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
                  {appointment.fullName || appointment.user?.fullName || "N/A"}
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
            {appointment.agenda && (
              <div className="flex items-start gap-2 sm:col-span-2 lg:col-span-3">
                <FileText className="w-4 h-4 sm:w-5 sm:h-5 text-purple-600 flex-shrink-0 mt-0.5" />
                <div className="min-w-0 flex-1">
                  <p className="text-xs text-gray-500 mb-0.5">
                    Agenda/Particulars
                  </p>
                  <p className="text-sm font-medium text-gray-900 whitespace-pre-wrap break-words">
                    {appointment.agenda}
                  </p>
                </div>
              </div>
            )}

            {/* Status */}
            <div className="flex items-start gap-2">
              <div className="w-4 h-4 sm:w-5 sm:h-5 flex-shrink-0 mt-0.5" />
              <div className="min-w-0">
                <p className="text-xs text-gray-500 mb-0.5">Status</p>
                <div className="mt-1">
                  {getStatusBadge(appointment.appointmentStatus, appointment)}
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      );
    },
    [formatDate, formatTime, getStatusBadge]
  );

  return (
    <div className="bg-white rounded-lg shadow p-3 sm:p-4 md:p-6 w-full max-w-full overflow-hidden">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-3 sm:mb-4 md:mb-6 gap-2 sm:gap-3 md:gap-4">
        <h2 className="text-base sm:text-lg md:text-xl lg:text-2xl font-bold text-gray-800 truncate">
          All Appointments
        </h2>
        <div className="flex items-center gap-2 flex-shrink-0">
          <button
            onClick={() => onRefresh && onRefresh()}
            className="flex items-center gap-1.5 sm:gap-2 px-2 sm:px-2.5 md:px-3 lg:px-4 py-1.5 sm:py-2 text-xs sm:text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors whitespace-nowrap"
          >
            <RefreshCw className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            <span className="hidden sm:inline">Refresh</span>
          </button>
        </div>
      </div>

      {/* Status Filter */}
      <div className="mb-3 sm:mb-4 md:mb-6">
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="w-full sm:w-auto min-w-[140px] px-2.5 sm:px-3 md:px-4 py-1.5 sm:py-2 text-xs sm:text-sm md:text-base border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
        >
          <option value="all">All Status</option>
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
        </select>
      </div>

      {/* DataTable */}
      <DataTable
        data={filteredAppointments}
        columns={columns}
        loading={loading}
        searchPlaceholder="Search by name, email, or unit..."
        pagination={true}
        rowsPerPageOptions={[5, 10, 25, 50]}
        sortable={true}
        emptyMessage="No appointments found"
        renderExpandedRow={renderAppointmentDetails}
        isRowExpanded={(row) => expandedAppointments.has(row.id)}
      />

      {/* Reschedule Modal */}
      <AnimatePresence>
        {showRescheduleModal && selectedAppointment && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="fixed inset-0 bg-black/50 z-40 flex items-center justify-center p-4 backdrop-blur-sm"
            onClick={() => setShowRescheduleModal(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              transition={{ duration: 0.3 }}
              className="relative z-50 bg-white rounded-2xl shadow-2xl w-full max-w-7xl mx-auto max-h-[90vh] overflow-hidden flex flex-col"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Purple Header */}
              <div className="bg-gradient-to-r from-purple-600 to-purple-700 p-4 md:p-6 text-white rounded-t-2xl flex-shrink-0">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 md:gap-4">
                    <img
                      src={depedLogo}
                      alt="DepEd Logo"
                      className="w-8 h-8 md:w-12 md:h-12 object-contain"
                    />
                    <div>
                      <h1 className="text-base md:text-xl font-bold">
                        Reschedule Appointment
                      </h1>
                      <p className="text-purple-100 text-xs md:text-sm">
                        Office of the Schools Division Superintendent
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowRescheduleModal(false)}
                    className="p-1.5 md:p-2 hover:bg-purple-800 rounded-lg transition-colors"
                    aria-label="Close"
                  >
                    <X className="w-4 h-4 md:w-5 md:h-5" />
                  </button>
                </div>
              </div>

              {/* Two Panel Layout */}
              <div className="flex-1 overflow-y-auto">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-0 min-h-[600px] lg:min-h-[700px]">
                  {/* Left Panel - Form Inputs */}
                  <div className="p-4 md:p-6 lg:p-8 border-r-0 lg:border-r border-gray-200 flex items-center">
                    <div className="space-y-4 md:space-y-6 w-full">
                      {/* Full Name (Read-only) */}
                      <motion.div
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ duration: 0.4, delay: 0.1 }}
                      >
                        <label className="block text-xs md:text-sm font-semibold text-gray-700 mb-1.5 md:mb-2">
                          <User className="w-3 h-3 md:w-4 md:h-4 inline mr-1.5 md:mr-2 text-purple-600" />
                          Full Name
                        </label>
                        <input
                          type="text"
                          value={
                            selectedAppointment.fullName ||
                            selectedAppointment.user?.fullName ||
                            selectedAppointment.user?.email ||
                            "N/A"
                          }
                          readOnly
                          className="w-full px-3 py-2.5 md:px-4 md:py-3 text-sm border-2 rounded-lg bg-gray-50 text-gray-600 border-gray-300 cursor-not-allowed"
                        />
                      </motion.div>

                      {/* Unit Dropdown */}
                      <motion.div
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ duration: 0.4, delay: 0.2 }}
                      >
                        <label className="block text-xs md:text-sm font-semibold text-gray-700 mb-1.5 md:mb-2">
                          <Building2 className="w-3 h-3 md:w-4 md:h-4 inline mr-1.5 md:mr-2 text-purple-600" />
                          Unit <span className="text-red-500">*</span>
                        </label>
                        <DropdownComponent
                          items={unitOptions}
                          selectedValue={rescheduleData.unitId}
                          onSelect={(item) => {
                            setRescheduleData({
                              ...rescheduleData,
                              unitId: item.value,
                            });
                            if (rescheduleErrors.unitId) {
                              setRescheduleErrors({
                                ...rescheduleErrors,
                                unitId: "",
                              });
                            }
                          }}
                          placeholder="Select Unit"
                          displayValue={selectedUnitName}
                          buttonClassName={
                            rescheduleErrors.unitId
                              ? "border-red-500"
                              : "border-gray-300"
                          }
                        />
                        {rescheduleErrors.unitId && (
                          <p className="text-red-500 text-xs mt-1">
                            {rescheduleErrors.unitId}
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
                          Appointment Date{" "}
                          <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="text"
                          value={
                            rescheduleData.appointmentDate
                              ? new Date(
                                  rescheduleData.appointmentDate
                                ).toLocaleDateString("en-US", {
                                  year: "numeric",
                                  month: "long",
                                  day: "numeric",
                                })
                              : ""
                          }
                          placeholder="Select a date from the calendar"
                          readOnly
                          className={`w-full px-3 py-2.5 md:px-4 md:py-3 text-sm border-2 rounded-lg bg-white text-gray-700 focus:outline-none focus:border-purple-600 transition-colors cursor-pointer ${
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
                      </motion.div>

                      {/* Particulars/Agenda */}
                      <motion.div
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ duration: 0.4, delay: 0.4 }}
                      >
                        <label className="block text-xs md:text-sm font-semibold text-gray-700 mb-1.5 md:mb-2">
                          <FileText className="w-3 h-3 md:w-4 md:h-4 inline mr-1.5 md:mr-2 text-purple-600" />
                          Particulars
                        </label>
                        <textarea
                          value={selectedAppointment.agenda || ""}
                          readOnly
                          placeholder="No particulars provided"
                          rows={4}
                          className="w-full px-3 py-2.5 md:px-4 md:py-3 text-sm border-2 rounded-lg bg-gray-50 text-gray-600 border-gray-300 resize-none cursor-not-allowed"
                        />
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
                            className={`w-full px-3 py-2.5 md:px-4 md:py-3 text-sm border-2 rounded-lg bg-white text-gray-700 focus:outline-none focus:border-purple-600 transition-colors ${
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
                            className={`w-full px-3 py-2.5 md:px-4 md:py-3 text-sm border-2 rounded-lg bg-white text-gray-700 focus:outline-none focus:border-purple-600 transition-colors ${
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
                        </motion.div>
                      </div>

                      {/* Buttons */}
                      <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.4, delay: 0.7 }}
                        className="flex gap-3 md:gap-4 pt-3 md:pt-4"
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setShowRescheduleModal(false);
                            setRescheduleData({
                              appointmentDate: null,
                              startTime: "",
                              endTime: "",
                              unitId: "",
                            });
                            setRescheduleErrors({});
                          }}
                          className="flex-1 px-4 py-2.5 md:px-6 md:py-3 text-sm md:text-base bg-gray-200 text-gray-700 font-semibold rounded-lg hover:bg-gray-300 transition-colors"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={handleReschedule}
                          disabled={rescheduleLoading}
                          className="flex-1 px-4 py-2.5 md:px-6 md:py-3 text-sm md:text-base bg-purple-600 text-white font-semibold rounded-lg hover:bg-purple-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          {rescheduleLoading
                            ? "Rescheduling..."
                            : "Reschedule Appointment"}
                        </button>
                      </motion.div>
                    </div>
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
                            busyDays={busyDays}
                            value={rescheduleData.appointmentDate}
                            onChange={(date) => {
                              setRescheduleData({
                                ...rescheduleData,
                                appointmentDate: date,
                              });
                              if (rescheduleErrors.appointmentDate) {
                                setRescheduleErrors({
                                  ...rescheduleErrors,
                                  appointmentDate: "",
                                });
                              }
                              // Fetch appointments for the selected date
                              fetchAppointmentsForDate(date);
                            }}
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
                                {rescheduleData.appointmentDate
                                  ? new Date(
                                      rescheduleData.appointmentDate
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
                                  const isRejected = status === "rejected";

                                  return (
                                    <div
                                      key={appointment.id}
                                      className={`border rounded p-2 text-xs ${
                                        isPending
                                          ? "bg-yellow-50 border-yellow-300"
                                          : isApproved
                                          ? "bg-green-50 border-green-300"
                                          : isRejected
                                          ? "bg-red-50 border-red-300"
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
                                              : isRejected
                                              ? "text-red-700"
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
                                              : isRejected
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
                                      {rescheduleData.appointmentDate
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
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
