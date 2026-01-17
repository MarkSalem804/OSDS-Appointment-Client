import { useState, useEffect, useMemo } from "react";
import { motion } from "framer-motion";
import {
  ChevronLeft,
  ChevronRight,
  Settings,
  Calendar,
  Clock,
  CheckCircle,
  XCircle,
  RefreshCw,
} from "lucide-react";
import { Card } from "flowbite-react";
import DropdownComponent from "./Dropdown";
import { useAuth } from "../contexts/AuthContext";
import { getAllBusyDays } from "../services/busy-day-service";
import { getBusyTimeSlotsForDate } from "../services/busy-time-slot-service";

// Animated Number Component
function AnimatedNumber({ value }) {
  const [displayValue, setDisplayValue] = useState(0);

  useEffect(() => {
    const duration = 1000; // 1 second
    const steps = 30;
    const increment = value / steps;
    const stepDuration = duration / steps;
    let current = 0;
    let step = 0;

    const timer = setInterval(() => {
      step++;
      current = Math.min(increment * step, value);
      setDisplayValue(Math.round(current));

      if (step >= steps) {
        clearInterval(timer);
        setDisplayValue(value);
      }
    }, stepDuration);

    return () => clearInterval(timer);
  }, [value]);

  return <span>{displayValue}</span>;
}

// Calculate Easter date (simplified algorithm)
const calculateEaster = (year) => {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(year, month - 1, day);
};

// Get holiday name for a date (Philippine holidays)
const getHolidayName = (date) => {
  const year = date.getFullYear();
  const month = date.getMonth();
  const day = date.getDate();
  const dayOfWeek = date.getDay();

  // Fixed holidays with names
  const fixedHolidays = [
    { month: 0, day: 1, name: "New Year's Day" },
    { month: 1, day: 14, name: "Valentine's Day" },
    { month: 3, day: 9, name: "Araw ng Kagitingan" },
    { month: 4, day: 1, name: "Labor Day" },
    { month: 5, day: 12, name: "Independence Day" },
    { month: 7, day: 21, name: "Ninoy Aquino Day" },
    { month: 10, day: 1, name: "All Saints' Day" },
    { month: 10, day: 30, name: "Bonifacio Day" },
    { month: 11, day: 25, name: "Christmas Day" },
    { month: 11, day: 30, name: "Rizal Day" },
  ];

  // Check fixed holidays
  for (const holiday of fixedHolidays) {
    if (month === holiday.month && day === holiday.day) {
      return holiday.name;
    }
  }

  // Check for National Heroes Day (last Monday of August)
  if (month === 7 && dayOfWeek === 1) {
    const lastDayOfMonth = new Date(year, 8, 0).getDate();
    const lastDayDate = new Date(year, 7, lastDayOfMonth);
    const lastDayOfWeek = lastDayDate.getDay();
    const daysToSubtract = (lastDayOfWeek + 6) % 7;
    const lastMonday = lastDayOfMonth - daysToSubtract;

    if (day === lastMonday) {
      return "National Heroes Day";
    }
  }

  // Check for Easter Monday (movable)
  const easterDate = calculateEaster(year);
  const easterMonday = new Date(easterDate);
  easterMonday.setDate(easterDate.getDate() + 1);
  if (month === easterMonday.getMonth() && day === easterMonday.getDate()) {
    return "Easter Monday";
  }

  // Check for Maundy Thursday and Good Friday (movable)
  const goodFriday = new Date(easterDate);
  goodFriday.setDate(easterDate.getDate() - 1);
  const maundyThursday = new Date(goodFriday);
  maundyThursday.setDate(goodFriday.getDate() - 1);

  if (month === maundyThursday.getMonth() && day === maundyThursday.getDate()) {
    return "Maundy Thursday";
  }
  if (month === goodFriday.getMonth() && day === goodFriday.getDate()) {
    return "Good Friday";
  }

  return null;
};

export default function CalendarView({ appointments = [] }) {
  const { profile } = useAuth();
  const isAdmin = profile?.role === "admin";

  const [currentDate, setCurrentDate] = useState(new Date());
  const [viewMode, setViewMode] = useState("week"); // day, week, month
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [displayMonth, setDisplayMonth] = useState(new Date().getMonth());
  const [displayYear, setDisplayYear] = useState(new Date().getFullYear());
  const [busyDays, setBusyDays] = useState(new Set());
  const [busyTimeSlots, setBusyTimeSlots] = useState({}); // Map of date strings to busy time slots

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

  // Get current week dates (Sunday to Saturday) - memoized
  const weekDates = useMemo(() => {
    const today = new Date(currentDate);
    const day = today.getDay(); // 0 = Sunday, 1 = Monday, etc.
    const diff = today.getDate() - day; // Get to Sunday
    const sunday = new Date(today.setDate(diff));
    const dates = [];
    for (let i = 0; i < 7; i++) {
      const date = new Date(sunday);
      date.setDate(sunday.getDate() + i);
      dates.push(date);
    }
    return dates;
  }, [currentDate]);

  // Fetch busy time slots for the current week
  useEffect(() => {
    const fetchBusyTimeSlots = async () => {
      try {
        const slotsMap = {};
        for (const date of weekDates) {
          const year = date.getFullYear();
          const month = String(date.getMonth() + 1).padStart(2, "0");
          const day = String(date.getDate()).padStart(2, "0");
          const dateStr = `${year}-${month}-${day}`;

          // Skip if it's a busy day, weekend, or holiday
          const dayOfWeek = date.getDay();
          const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
          const isHoliday = getHolidayName(date) !== null;
          const isBusyDay = busyDays.has(dateStr);

          if (!isWeekend && !isHoliday && !isBusyDay) {
            try {
              const slots = await getBusyTimeSlotsForDate(date);
              slotsMap[dateStr] = slots || [];
            } catch (error) {
              console.error(
                `Error fetching busy time slots for ${dateStr}:`,
                error
              );
              slotsMap[dateStr] = [];
            }
          } else {
            slotsMap[dateStr] = [];
          }
        }
        setBusyTimeSlots(slotsMap);
      } catch (error) {
        console.error("Error fetching busy time slots:", error);
      }
    };

    fetchBusyTimeSlots();
  }, [weekDates, busyDays]);

  // Filter appointments based on user role
  // Admins see pending appointments, regular users see approved appointments
  const filteredAppointments = useMemo(() => {
    if (isAdmin) {
      // For admins: show pending appointments
      return appointments.filter((apt) => apt.appointmentStatus === "pending");
    } else {
      // For regular users: show approved appointments
      return appointments.filter((apt) => apt.appointmentStatus === "approved");
    }
  }, [appointments, isAdmin]);

  // For calendar grid: always show approved appointments
  const calendarAppointments = useMemo(() => {
    return appointments.filter((apt) => apt.appointmentStatus === "approved");
  }, [appointments]);

  // Get current month and year for display
  const currentMonth = new Date(displayYear, displayMonth).toLocaleDateString(
    "en-US",
    {
      month: "long",
      year: "numeric",
    }
  );

  // Get first day of month and number of days
  const firstDayOfMonth = new Date(displayYear, displayMonth, 1);
  const lastDayOfMonth = new Date(displayYear, displayMonth + 1, 0);
  const daysInMonth = lastDayOfMonth.getDate();
  const startingDayOfWeek = firstDayOfMonth.getDay();

  // Time slots (9:00 AM to 2:00 PM)
  const timeSlots = [];
  // Add 9 AM to 11 AM
  for (let hour = 9; hour <= 11; hour++) {
    timeSlots.push(`${hour}:00 AM`);
  }
  // Add 12 PM (noon)
  timeSlots.push("12:00 PM");
  // Add 1 PM to 2 PM
  for (let hour = 1; hour <= 2; hour++) {
    timeSlots.push(`${hour}:00 PM`);
  }

  // Get appointments for a specific date (for calendar grid - only approved)
  const getAppointmentsForDate = (date) => {
    return calendarAppointments.filter((apt) => {
      const aptDate = new Date(apt.appointmentDate);
      return (
        aptDate.getDate() === date.getDate() &&
        aptDate.getMonth() === date.getMonth() &&
        aptDate.getFullYear() === date.getFullYear()
      );
    });
  };

  // Color palette for appointments
  const appointmentColors = [
    "#10b981", // green-500
    "#3b82f6", // blue-500
    "#8b5cf6", // violet-500
    "#f59e0b", // amber-500
    "#ef4444", // red-500
    "#06b6d4", // cyan-500
    "#ec4899", // pink-500
    "#14b8a6", // teal-500
    "#f97316", // orange-500
    "#6366f1", // indigo-500
    "#84cc16", // lime-500
    "#a855f7", // purple-500
  ];

  // Get a distinct color for each appointment based on ID
  const getAppointmentColor = (appointmentId) => {
    if (!appointmentId) return appointmentColors[0];
    // Use modulo to cycle through colors
    const colorIndex = appointmentId % appointmentColors.length;
    return appointmentColors[colorIndex];
  };

  // Format time for display
  const formatTime = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  // Calculate position and height for appointment blocks
  const getAppointmentStyle = (appointment) => {
    const startTime = new Date(appointment.appointmentStartTime);
    const endTime = new Date(appointment.appointmentEndTime);

    // Convert to hours (9 AM = 9, 2 PM = 14, etc.)
    const startHour = startTime.getHours() + startTime.getMinutes() / 60;
    const endHour = endTime.getHours() + endTime.getMinutes() / 60;

    // Calculate position (9 AM = 0%, 2 PM = 100%)
    // Time range: 9 AM (9) to 2 PM (14) = 5 hours
    const startPercent = ((startHour - 9) / 5) * 100;
    const endPercent = ((endHour - 9) / 5) * 100;
    const heightPercent = endPercent - startPercent;

    // Get distinct color for this appointment
    const backgroundColor = getAppointmentColor(appointment.id);

    return {
      top: `${Math.max(0, startPercent)}%`,
      height: `${Math.max(5, heightPercent)}%`,
      backgroundColor,
    };
  };

  // Calculate position and height for busy time slot blocks
  const getBusyTimeSlotStyle = (busySlot) => {
    const startTime = new Date(busySlot.startTime);
    const endTime = new Date(busySlot.endTime);

    // Convert to hours (9 AM = 9, 2 PM = 14, etc.)
    const startHour = startTime.getHours() + startTime.getMinutes() / 60;
    const endHour = endTime.getHours() + endTime.getMinutes() / 60;

    // Calculate position (9 AM = 0%, 2 PM = 100%)
    // Time range: 9 AM (9) to 2 PM (14) = 5 hours
    const startPercent = ((startHour - 9) / 5) * 100;
    const endPercent = ((endHour - 9) / 5) * 100;
    const heightPercent = endPercent - startPercent;

    return {
      top: `${Math.max(0, startPercent)}%`,
      height: `${Math.max(3, heightPercent)}%`,
    };
  };

  // Navigate months
  const navigateMonth = (direction) => {
    setDisplayMonth((prev) => {
      const newMonth = prev + direction;
      if (newMonth < 0) {
        setDisplayYear((y) => y - 1);
        return 11; // December
      } else if (newMonth > 11) {
        setDisplayYear((y) => y + 1);
        return 0; // January
      }
      return newMonth;
    });
  };

  // Navigate weeks
  const navigateWeek = (direction) => {
    setCurrentDate((prev) => {
      const newDate = new Date(prev);
      newDate.setDate(prev.getDate() + direction * 7);
      // Update displayMonth and displayYear to sync mini calendar
      setDisplayMonth(newDate.getMonth());
      setDisplayYear(newDate.getFullYear());
      setSelectedYear(newDate.getFullYear());
      return newDate;
    });
  };

  // Handle year change
  const handleYearChange = (year) => {
    setSelectedYear(year);
    setDisplayYear(year);
  };

  // Generate year options (current year ± 5 years)
  const currentYear = new Date().getFullYear();
  const yearOptions = [];
  for (let i = currentYear - 5; i <= currentYear + 5; i++) {
    yearOptions.push({
      id: i,
      label: i.toString(),
      value: i,
      onClick: () => handleYearChange(i),
      className: selectedYear === i ? "bg-blue-100 text-blue-700" : "",
    });
  }

  // Generate calendar days (always 42 cells = 6 rows × 7 days)
  const calendarDays = [];
  // Add empty cells for days before month starts
  for (let i = 0; i < startingDayOfWeek; i++) {
    calendarDays.push(null);
  }
  // Add days of the month
  for (let day = 1; day <= daysInMonth; day++) {
    calendarDays.push(day);
  }
  // Add empty cells at the end to always have 42 cells (6 rows)
  const totalCells = calendarDays.length;
  const remainingCells = 42 - totalCells;
  for (let i = 0; i < remainingCells; i++) {
    calendarDays.push(null);
  }

  const today = new Date();
  const isToday = (day) => {
    return (
      day === today.getDate() &&
      displayMonth === today.getMonth() &&
      displayYear === today.getFullYear()
    );
  };

  const selectedDay =
    currentDate.getMonth() === displayMonth &&
    currentDate.getFullYear() === displayYear
      ? currentDate.getDate()
      : null;

  // Check if a date is disabled (weekend, holiday, or busy)
  const isDateDisabled = (date) => {
    const dateToCheck = new Date(date);
    dateToCheck.setHours(0, 0, 0, 0);

    // Check if it's a weekend (Saturday or Sunday)
    const dayOfWeek = dateToCheck.getDay();
    if (dayOfWeek === 0 || dayOfWeek === 6) {
      return true; // Disable weekends
    }

    // Check if it's a holiday
    if (getHolidayName(dateToCheck) !== null) {
      return true; // Disable holidays
    }

    // Check if it's a busy day
    const year = dateToCheck.getFullYear();
    const month = String(dateToCheck.getMonth() + 1).padStart(2, "0");
    const day = String(dateToCheck.getDate()).padStart(2, "0");
    const dateStr = `${year}-${month}-${day}`;
    if (busyDays.has(dateStr)) {
      return true; // Disable busy days
    }

    return false;
  };

  // Calculate statistics
  const totalAppointments = appointments.length;
  const pendingAppointments = appointments.filter(
    (apt) => apt.appointmentStatus === "pending"
  ).length;
  const approvedAppointments = appointments.filter(
    (apt) => apt.appointmentStatus === "approved"
  ).length;
  const rejectedAppointments = appointments.filter(
    (apt) => apt.appointmentStatus === "rejected"
  ).length;
  const rescheduledAppointments = appointments.filter(
    (apt) => apt.appointmentStatus === "rescheduled"
  ).length;

  // Animation variants for stat cards
  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1,
        delayChildren: 0.1,
      },
    },
  };

  const cardVariants = {
    hidden: { opacity: 0, y: 20, scale: 0.9 },
    visible: {
      opacity: 1,
      y: 0,
      scale: 1,
      transition: {
        duration: 0.5,
        ease: "easeOut",
      },
    },
  };

  const progressBarVariants = {
    hidden: { width: 0 },
    visible: {
      width: "100%",
      transition: {
        duration: 1,
        delay: 0.3,
        ease: "easeOut",
      },
    },
  };

  return (
    <div className="space-y-6">
      {/* Stat Cards - Dark Theme (Individual Cards) */}
      <motion.div
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4"
        variants={containerVariants}
        initial="hidden"
        animate="visible"
      >
        {/* Total Appointments */}
        <motion.div
          className="bg-gradient-to-br from-white to-purple-300 rounded-lg p-6 min-h-[120px] flex flex-col justify-between border-0 shadow-md cursor-pointer"
          variants={cardVariants}
          whileHover={{ scale: 1.05, y: -5 }}
          transition={{ type: "spring", stiffness: 300, damping: 20 }}
        >
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Calendar className="w-5 h-5 text-purple-700" />
              <p className="text-sm font-medium text-purple-800">
                Total Appointments
              </p>
            </div>
            <p className="text-sm text-purple-800">
              <span className="text-purple-600 font-bold">
                <AnimatedNumber value={totalAppointments} />
              </span>{" "}
              out of {totalAppointments || 1}
            </p>
          </div>
          <div className="w-full bg-purple-200 rounded-full h-2.5 overflow-hidden">
            <motion.div
              className="bg-white h-2.5 rounded-full"
              initial={{ width: 0 }}
              animate={{
                width: `${totalAppointments > 0 ? 100 : 0}%`,
              }}
              transition={{ duration: 1, delay: 0.3, ease: "easeOut" }}
            ></motion.div>
          </div>
        </motion.div>

        {/* Pending */}
        <motion.div
          className="bg-gradient-to-br from-white to-yellow-300 rounded-lg p-6 min-h-[120px] flex flex-col justify-between border-0 shadow-md cursor-pointer"
          variants={cardVariants}
          whileHover={{ scale: 1.05, y: -5 }}
          transition={{ type: "spring", stiffness: 300, damping: 20 }}
        >
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Clock className="w-5 h-5 text-yellow-700" />
              <p className="text-sm font-medium text-yellow-800">
                Pending Appointments
              </p>
            </div>
            <p className="text-sm text-yellow-800">
              <span className="text-yellow-600 font-bold">
                <AnimatedNumber value={pendingAppointments} />
              </span>{" "}
              out of {totalAppointments || 1}
            </p>
          </div>
          <div className="w-full bg-yellow-200 rounded-full h-2.5 overflow-hidden">
            <motion.div
              className="bg-white h-2.5 rounded-full"
              initial={{ width: 0 }}
              animate={{
                width: `${
                  totalAppointments > 0
                    ? (pendingAppointments / totalAppointments) * 100
                    : 0
                }%`,
              }}
              transition={{ duration: 1, delay: 0.3, ease: "easeOut" }}
            ></motion.div>
          </div>
        </motion.div>

        {/* Approved */}
        <motion.div
          className="bg-gradient-to-br from-white to-green-300 rounded-lg p-6 min-h-[120px] flex flex-col justify-between border-0 shadow-md cursor-pointer"
          variants={cardVariants}
          whileHover={{ scale: 1.05, y: -5 }}
          transition={{ type: "spring", stiffness: 300, damping: 20 }}
        >
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <CheckCircle className="w-5 h-5 text-green-700" />
              <p className="text-sm font-medium text-green-800">
                Approved Appointments
              </p>
            </div>
            <p className="text-sm text-green-800">
              <span className="text-green-600 font-bold">
                <AnimatedNumber value={approvedAppointments} />
              </span>{" "}
              out of {totalAppointments || 1}
            </p>
          </div>
          <div className="w-full bg-green-200 rounded-full h-2.5 overflow-hidden">
            <motion.div
              className="bg-white h-2.5 rounded-full"
              initial={{ width: 0 }}
              animate={{
                width: `${
                  totalAppointments > 0
                    ? (approvedAppointments / totalAppointments) * 100
                    : 0
                }%`,
              }}
              transition={{ duration: 1, delay: 0.3, ease: "easeOut" }}
            ></motion.div>
          </div>
        </motion.div>

        {/* Rejected */}
        <motion.div
          className="bg-gradient-to-br from-white to-red-300 rounded-lg p-6 min-h-[120px] flex flex-col justify-between border-0 shadow-md cursor-pointer"
          variants={cardVariants}
          whileHover={{ scale: 1.05, y: -5 }}
          transition={{ type: "spring", stiffness: 300, damping: 20 }}
        >
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <XCircle className="w-5 h-5 text-red-700" />
              <p className="text-sm font-medium text-red-800">
                Rejected Appointments
              </p>
            </div>
            <p className="text-sm text-red-800">
              <span className="text-red-600 font-bold">
                <AnimatedNumber value={rejectedAppointments} />
              </span>{" "}
              out of {totalAppointments || 1}
            </p>
          </div>
          <div className="w-full bg-red-200 rounded-full h-2.5 overflow-hidden">
            <motion.div
              className="bg-white h-2.5 rounded-full"
              initial={{ width: 0 }}
              animate={{
                width: `${
                  totalAppointments > 0
                    ? (rejectedAppointments / totalAppointments) * 100
                    : 0
                }%`,
              }}
              transition={{ duration: 1, delay: 0.3, ease: "easeOut" }}
            ></motion.div>
          </div>
        </motion.div>

        {/* Rescheduled */}
        <motion.div
          className="bg-gradient-to-br from-white to-blue-300 rounded-lg p-6 min-h-[120px] flex flex-col justify-between border-0 shadow-md cursor-pointer"
          variants={cardVariants}
          whileHover={{ scale: 1.05, y: -5 }}
          transition={{ type: "spring", stiffness: 300, damping: 20 }}
        >
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <RefreshCw className="w-5 h-5 text-blue-700" />
              <p className="text-sm font-medium text-blue-800">
                Rescheduled Appointments
              </p>
            </div>
            <p className="text-sm text-blue-800">
              <span className="text-blue-600 font-bold">
                <AnimatedNumber value={rescheduledAppointments} />
              </span>{" "}
              out of {totalAppointments || 1}
            </p>
          </div>
          <div className="w-full bg-blue-200 rounded-full h-2.5 overflow-hidden">
            <motion.div
              className="bg-white h-2.5 rounded-full"
              initial={{ width: 0 }}
              animate={{
                width: `${
                  totalAppointments > 0
                    ? (rescheduledAppointments / totalAppointments) * 100
                    : 0
                }%`,
              }}
              transition={{ duration: 1, delay: 0.3, ease: "easeOut" }}
            ></motion.div>
          </div>
        </motion.div>
      </motion.div>

      {/* Calendar Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 lg:items-start">
        {/* Left Panel - Calendar Overview */}
        <div className="lg:col-span-1 flex flex-col space-y-4 h-full">
          {/* Mini Calendar */}
          <Card>
            <div className="bg-purple-600 text-white px-4 py-3 rounded-t-lg -m-4 mb-4 flex items-center justify-between">
              <h3 className="text-sm font-semibold">{currentMonth}</h3>
              <div className="flex gap-1">
                <button
                  onClick={() => navigateMonth(-1)}
                  className="p-1 hover:bg-purple-700 rounded transition-colors"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  onClick={() => navigateMonth(1)}
                  className="p-1 hover:bg-purple-700 rounded transition-colors"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Calendar Grid */}
            <div className="grid grid-cols-7 gap-1 mb-2">
              {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => (
                <div
                  key={day}
                  className="text-xs font-medium text-gray-500 text-center py-1"
                >
                  {day}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-1 min-h-[192px]">
              {calendarDays.map((day, index) => {
                if (day === null) {
                  return <div key={`empty-${index}`} className="h-8"></div>;
                }
                const date = new Date(displayYear, displayMonth, day);
                const disabled = isDateDisabled(date);
                const isWeekend = date.getDay() === 0 || date.getDay() === 6;
                const isHoliday = getHolidayName(date) !== null;
                const year = date.getFullYear();
                const month = String(date.getMonth() + 1).padStart(2, "0");
                const dayStr = String(date.getDate()).padStart(2, "0");
                const dateStr = `${year}-${month}-${dayStr}`;
                const isBusy = busyDays.has(dateStr);

                return (
                  <button
                    key={day}
                    onClick={() => {
                      const newDate = new Date(displayYear, displayMonth, day);
                      setCurrentDate(newDate);
                    }}
                    className={`h-8 w-8 rounded text-xs font-medium transition-colors ${
                      isToday(day)
                        ? "bg-orange-500 text-white"
                        : disabled
                        ? "bg-gray-200 text-gray-400 cursor-not-allowed"
                        : selectedDay === day &&
                          currentDate.getMonth() === displayMonth &&
                          currentDate.getFullYear() === displayYear
                        ? "bg-purple-100 text-purple-700"
                        : "text-gray-700 hover:bg-gray-100"
                    }`}
                    title={
                      disabled
                        ? isWeekend
                          ? "Not available during weekends"
                          : isHoliday
                          ? `${getHolidayName(
                              date
                            )} - No appointments available`
                          : isBusy
                          ? "This date is busy"
                          : ""
                        : ""
                    }
                  >
                    {day}
                  </button>
                );
              })}
            </div>
          </Card>

          {/* My Appointments / Pending Appointments */}
          <Card className="flex-1 flex flex-col">
            <div className="bg-blue-600 text-white px-4 py-3 rounded-t-lg -m-4 mb-4">
              <h3 className="text-sm font-semibold">
                {isAdmin ? "Pending Appointments" : "My Appointments"}
              </h3>
            </div>
            <div className="space-y-2 flex-1 overflow-y-auto min-h-0">
              {filteredAppointments.length === 0 ? (
                <p className="text-sm text-gray-500 text-center py-4">
                  {isAdmin
                    ? "No pending appointments"
                    : "No appointments scheduled"}
                </p>
              ) : (
                filteredAppointments
                  .sort((a, b) => {
                    const dateA = new Date(a.appointmentDate);
                    const dateB = new Date(b.appointmentDate);
                    return dateA - dateB;
                  })
                  .map((appointment, index) => {
                    const aptDate = new Date(appointment.appointmentDate);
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

                    return (
                      <div
                        key={appointment.id || index}
                        className="p-2 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-semibold text-gray-800 truncate">
                              {appointment.fullName ||
                                appointment.user?.fullName ||
                                "Guest"}
                            </p>
                            <p className="text-xs text-gray-600 mt-1">
                              {aptDate.toLocaleDateString("en-US", {
                                month: "short",
                                day: "numeric",
                              })}
                            </p>
                            <p className="text-xs text-gray-500 mt-1">
                              {startTime} - {endTime}
                            </p>
                            <p className="text-xs text-gray-500">
                              {appointment.unit?.name || "N/A"}
                            </p>
                          </div>
                          <span
                            className={`px-2 py-1 rounded-full text-xs font-medium flex-shrink-0 ${
                              appointment.appointmentStatus === "approved"
                                ? "bg-green-100 text-green-700"
                                : appointment.appointmentStatus === "rejected"
                                ? "bg-red-100 text-red-700"
                                : "bg-yellow-100 text-yellow-700"
                            }`}
                          >
                            {appointment.appointmentStatus || "pending"}
                          </span>
                        </div>
                      </div>
                    );
                  })
              )}
            </div>
          </Card>
        </div>

        {/* Right Panel - Main Calendar Grid */}
        <div className="lg:col-span-3 h-full">
          <Card className="h-full flex flex-col">
            {/* Calendar Header */}
            <div className="flex items-center justify-between mb-6 flex-shrink-0">
              <div className="flex items-center gap-4">
                <button
                  onClick={() => navigateWeek(-1)}
                  className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <h2 className="text-lg font-semibold text-gray-800">
                  {weekDates[0].toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                  })}{" "}
                  -{" "}
                  {weekDates[weekDates.length - 1].toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                  })}
                </h2>
                <button
                  onClick={() => navigateWeek(1)}
                  className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </div>

              <div className="flex items-center gap-2">
                {/* Year Filter */}
                <div className="w-28">
                  <DropdownComponent
                    label={selectedYear.toString()}
                    items={yearOptions}
                    placement="bottom-end"
                    buttonClassName="px-3 py-2 text-sm border-purple-600"
                    modalTitle="Select Year"
                  />
                </div>
                <button
                  onClick={() => setViewMode("day")}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                    viewMode === "day"
                      ? "bg-blue-600 text-white"
                      : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                  }`}
                >
                  Day
                </button>
                <button
                  onClick={() => setViewMode("week")}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                    viewMode === "week"
                      ? "bg-blue-600 text-white"
                      : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                  }`}
                >
                  Week
                </button>
                <button
                  onClick={() => setViewMode("month")}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                    viewMode === "month"
                      ? "bg-blue-600 text-white"
                      : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                  }`}
                >
                  Month
                </button>
                <button className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
                  <Settings className="w-5 h-5 text-gray-600" />
                </button>
              </div>
            </div>

            {/* Calendar Grid */}
            <div className="relative border border-gray-200 rounded-lg overflow-hidden flex-1 min-h-0">
              {/* Header Row */}
              <div className="grid grid-cols-8 bg-gray-50 border-b border-gray-200">
                <div className="border-r border-gray-200 p-2">
                  <div className="text-xs text-gray-500 font-medium">Time</div>
                </div>
                {weekDates.map((date, index) => {
                  const disabled = isDateDisabled(date);
                  return (
                    <div
                      key={index}
                      className={`border-r border-gray-200 ${
                        index === weekDates.length - 1 ? "" : ""
                      } p-2 text-center ${disabled ? "bg-gray-100" : ""}`}
                    >
                      <div
                        className={`text-xs font-semibold ${
                          disabled ? "text-gray-400" : "text-gray-800"
                        }`}
                      >
                        {date.toLocaleDateString("en-US", {
                          month: "short",
                          day: "numeric",
                        })}
                      </div>
                      <div
                        className={`text-xs mt-1 ${
                          disabled ? "text-gray-400" : "text-gray-500"
                        }`}
                      >
                        {date.toLocaleDateString("en-US", { weekday: "short" })}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Time Slots and Events */}
              <div className="grid grid-cols-8">
                {/* Time Column */}
                <div className="border-r border-gray-200">
                  {timeSlots.map((time, index) => (
                    <div
                      key={time}
                      className="border-b border-gray-200 p-2 h-20 flex items-start"
                    >
                      <span className="text-xs text-gray-600 font-medium">
                        {time}
                      </span>
                    </div>
                  ))}
                </div>

                {/* Day Columns with Events */}
                {weekDates.map((date, dayIndex) => {
                  const dayAppointments = getAppointmentsForDate(date);
                  const disabled = isDateDisabled(date);
                  const isWeekend = date.getDay() === 0 || date.getDay() === 6;
                  const isHoliday = getHolidayName(date) !== null;
                  const year = date.getFullYear();
                  const month = String(date.getMonth() + 1).padStart(2, "0");
                  const dayStr = String(date.getDate()).padStart(2, "0");
                  const dateStr = `${year}-${month}-${dayStr}`;
                  const isBusy = busyDays.has(dateStr);
                  const dayBusyTimeSlots = busyTimeSlots[dateStr] || [];

                  return (
                    <div
                      key={dayIndex}
                      className={`border-r border-gray-200 ${
                        dayIndex === weekDates.length - 1 ? "" : ""
                      } relative ${disabled ? "bg-gray-100" : ""}`}
                    >
                      {/* Disabled Overlay */}
                      {disabled && (
                        <div className="absolute inset-0 bg-gray-200/40 z-20 pointer-events-none flex items-center justify-center">
                          <div className="bg-white/80 px-2 py-1 rounded text-xs font-medium text-gray-600 text-center">
                            {isWeekend
                              ? "Weekend"
                              : isHoliday
                              ? getHolidayName(date)
                              : isBusy
                              ? "Busy"
                              : ""}
                          </div>
                        </div>
                      )}

                      {timeSlots.map((time, timeIndex) => (
                        <div
                          key={timeIndex}
                          className="border-b border-gray-200 h-20"
                        ></div>
                      ))}

                      {/* Busy Time Slot Blocks */}
                      {!disabled &&
                        dayBusyTimeSlots.map((busySlot) => {
                          const style = getBusyTimeSlotStyle(busySlot);
                          return (
                            <div
                              key={busySlot.id}
                              className="absolute left-0 right-0 bg-gray-400/80 border-2 border-gray-500 rounded-md z-15"
                              style={style}
                              title={`Busy: ${formatTime(
                                busySlot.startTime
                              )} - ${formatTime(busySlot.endTime)}`}
                            >
                              <div className="flex items-center gap-1 h-full px-2">
                                <div className="w-1.5 h-1.5 rounded-full bg-gray-600"></div>
                                <p className="text-xs font-semibold text-white truncate">
                                  Busy: {formatTime(busySlot.startTime)} -{" "}
                                  {formatTime(busySlot.endTime)}
                                </p>
                              </div>
                            </div>
                          );
                        })}

                      {/* Appointment Blocks */}
                      {dayAppointments.map((appointment, aptIndex) => {
                        const style = getAppointmentStyle(appointment);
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

                        return (
                          <div
                            key={appointment.id || aptIndex}
                            className="absolute left-0 right-0 rounded-lg p-2 text-white text-xs shadow-md z-10"
                            style={style}
                          >
                            <div className="font-semibold truncate">
                              {appointment.fullName ||
                                appointment.user?.fullName ||
                                "Guest"}
                            </div>
                            <div className="text-xs opacity-90">
                              {startTime} - {endTime}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  );
                })}
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
