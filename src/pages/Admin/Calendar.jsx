import { useState, useEffect, useMemo, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ChevronLeft,
  ChevronRight,
  Calendar as CalendarIcon,
  Clock,
  Building2,
  User,
  FileText,
  Mail,
} from "lucide-react";
import { getAllAppointments } from "../../services/appointment-service";
import {
  markDayAsBusy,
  unmarkDayAsBusy,
  isDayBusy,
  getAllBusyDays,
} from "../../services/busy-day-service";
import {
  markTimeSlotAsBusy,
  unmarkTimeSlotAsBusy,
  getBusyTimeSlotsForDate,
} from "../../services/busy-time-slot-service";
import { useToast } from "../../contexts/ToastContext";
import { XCircle, CheckCircle2 } from "lucide-react";

export default function Calendar({ appointments: initialAppointments = [] }) {
  const { showSuccess, showError } = useToast();
  const [currentDate, setCurrentDate] = useState(new Date());
  const [appointments, setAppointments] = useState(initialAppointments);
  const [loading, setLoading] = useState(false);
  const [hoveredAppointment, setHoveredAppointment] = useState(null);
  const [popupPosition, setPopupPosition] = useState({ x: 0, y: 0 });
  const [popupSide, setPopupSide] = useState("right"); // 'right', 'left', or 'bottom'
  const appointmentRefs = useRef({});
  const [isCurrentDayBusy, setIsCurrentDayBusy] = useState(false);
  const [busyDays, setBusyDays] = useState(new Set());
  const [isTogglingBusy, setIsTogglingBusy] = useState(false);
  const [busyTimeSlots, setBusyTimeSlots] = useState([]);
  const [showTimeSlotModal, setShowTimeSlotModal] = useState(false);
  const [selectedTimeSlot, setSelectedTimeSlot] = useState(null);
  const [timeSlotStart, setTimeSlotStart] = useState("");
  const [timeSlotEnd, setTimeSlotEnd] = useState("");

  // Get today's date
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  // Format date for display
  const formatDateDisplay = (date) => {
    return date.toLocaleDateString("en-US", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  // Navigate to today
  const goToToday = () => {
    setCurrentDate(new Date());
  };

  // Navigate days
  const navigateDay = (direction) => {
    setCurrentDate((prev) => {
      const newDate = new Date(prev);
      newDate.setDate(prev.getDate() + direction);
      return newDate;
    });
  };

  // Generate time slots from 9 AM to 2 PM
  const timeSlots = useMemo(() => {
    const slots = [];
    for (let hour = 9; hour <= 14; hour++) {
      const period = hour >= 12 ? "PM" : "AM";
      const displayHour = hour > 12 ? hour - 12 : hour === 0 ? 12 : hour;
      slots.push({
        hour,
        displayHour,
        period,
        label: `${displayHour}:00 ${period}`,
      });
    }
    return slots;
  }, []);

  // Calculate Easter date (simplified algorithm)
  const calculateEaster = (year) => {
    // Anonymous Gregorian algorithm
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
  const getHolidayName = useCallback((date) => {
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

    if (
      month === maundyThursday.getMonth() &&
      day === maundyThursday.getDate()
    ) {
      return "Maundy Thursday";
    }
    if (month === goodFriday.getMonth() && day === goodFriday.getDate()) {
      return "Good Friday";
    }

    return null;
  }, []);

  // Check if a date is a holiday (Philippine holidays)
  const isHoliday = (date) => {
    return getHolidayName(date) !== null;
  };

  // Check if current date is a weekend (Saturday or Sunday)
  const isWeekend = useMemo(() => {
    const dayOfWeek = currentDate.getDay();
    return dayOfWeek === 0 || dayOfWeek === 6; // 0 = Sunday, 6 = Saturday
  }, [currentDate]);

  // Check if current date is a holiday
  const currentDateHoliday = useMemo(() => {
    return getHolidayName(currentDate);
  }, [currentDate, getHolidayName]);

  // Get all holidays for the current year
  const getAllHolidaysForYear = useMemo(() => {
    const year = currentDate.getFullYear();
    const holidays = [];

    // Fixed holidays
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

    fixedHolidays.forEach((holiday) => {
      const date = new Date(year, holiday.month, holiday.day);
      holidays.push({ date, name: holiday.name });
    });

    // National Heroes Day (last Monday of August)
    const lastDayOfAugust = new Date(year, 8, 0).getDate();
    const lastDayDate = new Date(year, 7, lastDayOfAugust);
    const lastDayOfWeek = lastDayDate.getDay();
    const daysToSubtract = (lastDayOfWeek + 6) % 7;
    const lastMonday = lastDayOfAugust - daysToSubtract;
    holidays.push({
      date: new Date(year, 7, lastMonday),
      name: "National Heroes Day",
    });

    // Easter-related holidays
    const easterDate = calculateEaster(year);
    const maundyThursday = new Date(easterDate);
    maundyThursday.setDate(easterDate.getDate() - 2);
    const goodFriday = new Date(easterDate);
    goodFriday.setDate(easterDate.getDate() - 1);
    const easterMonday = new Date(easterDate);
    easterMonday.setDate(easterDate.getDate() + 1);

    holidays.push({ date: maundyThursday, name: "Maundy Thursday" });
    holidays.push({ date: goodFriday, name: "Good Friday" });
    holidays.push({ date: easterMonday, name: "Easter Monday" });

    // Sort by date
    holidays.sort((a, b) => a.date - b.date);

    return holidays;
  }, [currentDate]);

  // Get appointments for the current date
  const getAppointmentsForDate = useMemo(() => {
    // Use local date components to avoid timezone issues
    const currentYear = currentDate.getFullYear();
    const currentMonth = currentDate.getMonth();
    const currentDay = currentDate.getDate();

    return appointments.filter((apt) => {
      if (apt.appointmentStatus !== "approved") return false;

      const aptDate = new Date(apt.appointmentDate);
      const aptYear = aptDate.getFullYear();
      const aptMonth = aptDate.getMonth();
      const aptDay = aptDate.getDate();

      return (
        aptYear === currentYear &&
        aptMonth === currentMonth &&
        aptDay === currentDay
      );
    });
  }, [appointments, currentDate]);

  // Color palette for appointments
  const colorPalette = [
    {
      bg: "bg-purple-600",
      hover: "hover:bg-purple-700",
      border: "border-purple-400",
    },
    {
      bg: "bg-blue-600",
      hover: "hover:bg-blue-700",
      border: "border-blue-400",
    },
    {
      bg: "bg-green-600",
      hover: "hover:bg-green-700",
      border: "border-green-400",
    },
    {
      bg: "bg-amber-600",
      hover: "hover:bg-amber-700",
      border: "border-amber-400",
    },
    { bg: "bg-red-600", hover: "hover:bg-red-700", border: "border-red-400" },
    {
      bg: "bg-indigo-600",
      hover: "hover:bg-indigo-700",
      border: "border-indigo-400",
    },
    {
      bg: "bg-pink-600",
      hover: "hover:bg-pink-700",
      border: "border-pink-400",
    },
    {
      bg: "bg-teal-600",
      hover: "hover:bg-teal-700",
      border: "border-teal-400",
    },
    {
      bg: "bg-orange-600",
      hover: "hover:bg-orange-700",
      border: "border-orange-400",
    },
    {
      bg: "bg-cyan-600",
      hover: "hover:bg-cyan-700",
      border: "border-cyan-400",
    },
    {
      bg: "bg-violet-600",
      hover: "hover:bg-violet-700",
      border: "border-violet-400",
    },
    {
      bg: "bg-rose-600",
      hover: "hover:bg-rose-700",
      border: "border-rose-400",
    },
  ];

  // Get color for appointment based on ID
  const getAppointmentColor = (appointmentId) => {
    const index = appointmentId % colorPalette.length;
    return colorPalette[index];
  };

  // Calculate appointment position and height
  const getAppointmentPosition = (appointment) => {
    const startTime = new Date(appointment.appointmentStartTime);
    const endTime = new Date(appointment.appointmentEndTime);

    const startHour = startTime.getHours() + startTime.getMinutes() / 60;
    const endHour = endTime.getHours() + endTime.getMinutes() / 60;

    // Calculate position in pixels
    // Each hour slot is 100px
    // GMT+08 row takes 100px at the top, so 9 AM starts at 100px
    // 9 AM = 100px, 10 AM = 200px, 11 AM = 300px, etc.
    const hoursPerPixel = 100; // 100px per hour
    const gmtOffset = 100; // Offset for GMT+08 row
    const startPixels = (startHour - 9) * hoursPerPixel + gmtOffset;
    const endPixels = (endHour - 9) * hoursPerPixel + gmtOffset;
    const heightPixels = endPixels - startPixels;

    return {
      top: `${startPixels}px`,
      height: `${Math.max(heightPixels, 24)}px`,
      minHeight: "24px",
    };
  };

  // Calculate busy time slot position and height
  const getBusyTimeSlotPosition = (busySlot) => {
    const startTime = new Date(busySlot.startTime);
    const endTime = new Date(busySlot.endTime);

    const startHour = startTime.getHours() + startTime.getMinutes() / 60;
    const endHour = endTime.getHours() + endTime.getMinutes() / 60;

    const hoursPerPixel = 100;
    const gmtOffset = 100;
    const startPixels = (startHour - 9) * hoursPerPixel + gmtOffset;
    const endPixels = (endHour - 9) * hoursPerPixel + gmtOffset;
    const heightPixels = endPixels - startPixels;

    return {
      top: `${startPixels}px`,
      height: `${Math.max(heightPixels, 20)}px`,
      minHeight: "20px",
    };
  };

  // Handle marking time slot as busy
  const handleMarkTimeSlotAsBusy = async () => {
    if (!timeSlotStart || !timeSlotEnd) {
      showError("Please select both start and end times");
      return;
    }

    try {
      const [startHours, startMinutes] = timeSlotStart.split(":").map(Number);
      const [endHours, endMinutes] = timeSlotEnd.split(":").map(Number);

      const startTime = new Date(currentDate);
      startTime.setHours(startHours, startMinutes, 0, 0);

      const endTime = new Date(currentDate);
      endTime.setHours(endHours, endMinutes, 0, 0);

      if (endTime <= startTime) {
        showError("End time must be after start time");
        return;
      }

      const result = await markTimeSlotAsBusy(currentDate, startTime, endTime);

      if (result.success) {
        showSuccess("Time slot marked as busy successfully");

        // Refresh busy time slots
        const slots = await getBusyTimeSlotsForDate(currentDate);
        setBusyTimeSlots(slots || []);

        setShowTimeSlotModal(false);
        setTimeSlotStart("");
        setTimeSlotEnd("");
        setSelectedTimeSlot(null);
      } else {
        showError(result.error || "Failed to mark time slot as busy");
      }
    } catch (error) {
      showError(error.message || "Failed to mark time slot as busy");
    }
  };

  // Handle unmarking time slot as busy
  const handleUnmarkTimeSlotAsBusy = async (id) => {
    try {
      const result = await unmarkTimeSlotAsBusy(id);

      if (result.success) {
        showSuccess("Time slot unmarked as busy successfully");

        // Refresh busy time slots
        const slots = await getBusyTimeSlotsForDate(currentDate);
        setBusyTimeSlots(slots || []);
      } else {
        showError(result.error || "Failed to unmark time slot as busy");
      }
    } catch (error) {
      showError(error.message || "Failed to unmark time slot as busy");
    }
  };

  // Format time for display
  const formatTime = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  // Format date for display
  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  // Handle mouse enter on appointment
  const handleAppointmentHover = (appointment, event) => {
    setHoveredAppointment(appointment);
    const rect = event.currentTarget.getBoundingClientRect();
    const calendarContainer = event.currentTarget.closest(
      ".calendar-container"
    );

    if (calendarContainer) {
      const containerRect = calendarContainer.getBoundingClientRect();
      const scrollTop = calendarContainer.scrollTop || 0;
      const scrollLeft = calendarContainer.scrollLeft || 0;

      // Calculate position relative to container
      const relativeLeft = rect.left - containerRect.left + scrollLeft;
      const relativeTop = rect.top - containerRect.top + scrollTop;

      // Get container dimensions
      const containerWidth = containerRect.width;
      const containerHeight = containerRect.height;

      // Popup dimensions (approximate)
      const popupWidth = 384; // w-96 = 384px
      const popupHeight = 450; // Increased to accommodate full text

      // Determine best position
      const spaceOnRight = containerWidth - (relativeLeft + rect.width);
      const spaceOnLeft = relativeLeft;
      const spaceOnBottom = containerHeight - (relativeTop + rect.height);

      let x, y, side;

      if (spaceOnRight > popupWidth + 20) {
        // Position to the right
        x = relativeLeft + rect.width + 10;
        y = relativeTop;
        side = "right";
      } else if (spaceOnLeft > popupWidth + 20) {
        // Position to the left
        x = relativeLeft - popupWidth - 10;
        y = relativeTop;
        side = "left";
      } else {
        // Position below (centered horizontally)
        x = Math.max(10, relativeLeft - (popupWidth - rect.width) / 2);
        y = relativeTop + rect.height + 10;
        side = "bottom";
      }

      // Ensure popup stays within container bounds
      x = Math.max(10, Math.min(x, containerWidth - popupWidth - 10));
      y = Math.max(10, Math.min(y, containerHeight - popupHeight - 10));

      setPopupPosition({ x, y });
      setPopupSide(side);
    }
  };

  // Handle mouse leave
  const handleAppointmentLeave = () => {
    setHoveredAppointment(null);
  };

  // Mini calendar helpers
  const [displayMonth, setDisplayMonth] = useState(new Date().getMonth());
  const [displayYear, setDisplayYear] = useState(new Date().getFullYear());

  const firstDayOfMonth = new Date(displayYear, displayMonth, 1);
  const lastDayOfMonth = new Date(displayYear, displayMonth + 1, 0);
  const daysInMonth = lastDayOfMonth.getDate();
  const startingDayOfWeek = firstDayOfMonth.getDay();

  const calendarDays = [];
  for (let i = 0; i < startingDayOfWeek; i++) {
    calendarDays.push(null);
  }
  for (let day = 1; day <= daysInMonth; day++) {
    calendarDays.push(day);
  }
  const remainingCells = 42 - calendarDays.length;
  for (let i = 0; i < remainingCells; i++) {
    calendarDays.push(null);
  }

  const isToday = (day) => {
    const today = new Date();
    return (
      day === today.getDate() &&
      displayMonth === today.getMonth() &&
      displayYear === today.getFullYear()
    );
  };

  const isSelected = (day) => {
    return (
      day === currentDate.getDate() &&
      displayMonth === currentDate.getMonth() &&
      displayYear === currentDate.getFullYear()
    );
  };

  const isHolidayDate = (day) => {
    if (day === null) return false;
    const date = new Date(displayYear, displayMonth, day);
    return isHoliday(date);
  };

  const navigateMonth = (direction) => {
    setDisplayMonth((prev) => {
      const newMonth = prev + direction;
      if (newMonth < 0) {
        setDisplayYear((y) => y - 1);
        return 11;
      } else if (newMonth > 11) {
        setDisplayYear((y) => y + 1);
        return 0;
      }
      return newMonth;
    });
  };

  const selectDate = (day) => {
    const newDate = new Date(displayYear, displayMonth, day);
    setCurrentDate(newDate);
  };

  const currentMonthName = new Date(
    displayYear,
    displayMonth
  ).toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });

  // Update display month/year when currentDate changes
  useEffect(() => {
    setDisplayMonth(currentDate.getMonth());
    setDisplayYear(currentDate.getFullYear());
  }, [currentDate]);

  // Check if current day is busy
  useEffect(() => {
    const checkBusyStatus = async () => {
      try {
        const dateStr = currentDate.toISOString().split("T")[0];
        const busy = await isDayBusy(currentDate);
        setIsCurrentDayBusy(busy);
      } catch (error) {
        console.error("Error checking busy status:", error);
      }
    };

    checkBusyStatus();
  }, [currentDate]);

  // Fetch busy time slots for current date
  useEffect(() => {
    const fetchBusyTimeSlots = async () => {
      try {
        const slots = await getBusyTimeSlotsForDate(currentDate);
        setBusyTimeSlots(slots || []);
      } catch (error) {
        console.error("Error fetching busy time slots:", error);
        setBusyTimeSlots([]);
      }
    };

    if (!isCurrentDayBusy && !isWeekend && !currentDateHoliday) {
      fetchBusyTimeSlots();
    } else {
      setBusyTimeSlots([]);
    }
  }, [currentDate, isCurrentDayBusy, isWeekend, currentDateHoliday]);

  // Fetch all busy days on mount
  useEffect(() => {
    const fetchBusyDays = async () => {
      try {
        const result = await getAllBusyDays();
        if (result.success) {
          const busyDatesSet = new Set(
            result.data.map(
              (bd) => new Date(bd.date).toISOString().split("T")[0]
            )
          );
          setBusyDays(busyDatesSet);
        }
      } catch (error) {
        console.error("Error fetching busy days:", error);
      }
    };

    fetchBusyDays();
  }, []);

  // Toggle busy status for current day
  const handleToggleBusy = async () => {
    if (isTogglingBusy) return;

    setIsTogglingBusy(true);
    try {
      if (isCurrentDayBusy) {
        // Unmark as busy
        await unmarkDayAsBusy(currentDate);
        setIsCurrentDayBusy(false);
        const dateStr = currentDate.toISOString().split("T")[0];
        setBusyDays((prev) => {
          const newSet = new Set(prev);
          newSet.delete(dateStr);
          return newSet;
        });
      } else {
        // Mark as busy
        const result = await markDayAsBusy(currentDate);
        setIsCurrentDayBusy(true);
        const dateStr = currentDate.toISOString().split("T")[0];
        setBusyDays((prev) => new Set(prev).add(dateStr));

        // Refresh appointments if any were moved
        if (result.data?.movedAppointments?.length > 0) {
          try {
            const appointmentsResult = await getAllAppointments();
            if (appointmentsResult.success) {
              setAppointments(appointmentsResult.data);
            }
          } catch (error) {
            console.error("Error refreshing appointments:", error);
          }
        }
      }
    } catch (error) {
      console.error("Error toggling busy status:", error);
      alert(error.message || "Failed to update busy status");
    } finally {
      setIsTogglingBusy(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-8rem)] flex flex-col bg-white rounded-lg shadow-sm overflow-hidden">
      {/* Top Navigation Bar */}
      <div className="border-b border-purple-200 bg-gradient-to-r from-purple-600 to-purple-700 px-4 py-3 flex items-center justify-between flex-shrink-0 shadow-md">
        <div className="flex items-center gap-4">
          {/* Menu Icon Placeholder */}
          <div className="w-10 h-10 flex items-center justify-center">
            <CalendarIcon className="w-6 h-6 text-white" />
          </div>

          {/* Today Button */}
          <button
            onClick={goToToday}
            className="px-4 py-2 text-sm font-medium text-purple-700 bg-white border border-purple-300 rounded-lg hover:bg-purple-50 transition-colors shadow-sm"
          >
            Today
          </button>

          {/* Date Navigation */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => navigateDay(-1)}
              className="p-2 hover:bg-purple-800 rounded-lg transition-colors"
            >
              <ChevronLeft className="w-5 h-5 text-white" />
            </button>
            <button
              onClick={() => navigateDay(1)}
              className="p-2 hover:bg-purple-800 rounded-lg transition-colors"
            >
              <ChevronRight className="w-5 h-5 text-white" />
            </button>
          </div>

          {/* Current Date Display */}
          <div className="ml-4">
            <h2 className="text-xl font-semibold text-white">
              {currentDate.toLocaleDateString("en-US", {
                month: "long",
                day: "numeric",
                year: "numeric",
              })}
            </h2>
            <p className="text-xs text-purple-100 mt-0.5">
              {currentDate.toLocaleDateString("en-US", { weekday: "long" })}
            </p>
          </div>
        </div>

        {/* Right Side Actions */}
        <div className="flex items-center gap-2">
          {!isCurrentDayBusy && !isWeekend && !currentDateHoliday && (
            <button
              onClick={() => setShowTimeSlotModal(true)}
              className="px-4 py-2 text-sm font-medium rounded-lg transition-colors flex items-center gap-2 bg-blue-500 text-white border border-blue-600 hover:bg-blue-600 shadow-md"
              title="Mark a specific time slot as busy"
            >
              <Clock className="w-4 h-4" />
              Mark Time Slot as Busy
            </button>
          )}
          <button
            onClick={handleToggleBusy}
            disabled={isTogglingBusy}
            className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors flex items-center gap-2 ${
              isCurrentDayBusy
                ? "bg-red-500 text-white border border-red-600 hover:bg-red-600 shadow-md"
                : "bg-amber-500 text-white border border-amber-600 hover:bg-amber-600 shadow-md"
            } ${isTogglingBusy ? "opacity-50 cursor-not-allowed" : ""}`}
            title={
              isCurrentDayBusy
                ? "Click to unmark this day as busy"
                : "Click to mark this day as busy"
            }
          >
            {isCurrentDayBusy ? (
              <>
                <XCircle className="w-4 h-4" />
                Mark as Available
              </>
            ) : (
              <>
                <CheckCircle2 className="w-4 h-4" />
                Mark as Busy
              </>
            )}
          </button>
        </div>
      </div>

      {/* Main Content Area */}
      <div
        className="flex-1 flex overflow-hidden min-h-0"
        style={{ height: "100%" }}
      >
        {/* Left Sidebar */}
        <div
          className="w-64 border-r border-gray-200 bg-white flex flex-col flex-shrink-0"
          style={{ height: "100%", overflow: "hidden" }}
        >
          {/* Mini Calendar */}
          <div className="p-4 border-b border-purple-200 flex-shrink-0">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-semibold text-purple-700">
                {currentMonthName}
              </h3>
              <div className="flex gap-1">
                <button
                  onClick={() => navigateMonth(-1)}
                  className="p-1 hover:bg-purple-100 rounded transition-colors"
                >
                  <ChevronLeft className="w-4 h-4 text-purple-600" />
                </button>
                <button
                  onClick={() => navigateMonth(1)}
                  className="p-1 hover:bg-purple-100 rounded transition-colors"
                >
                  <ChevronRight className="w-4 h-4 text-purple-600" />
                </button>
              </div>
            </div>

            {/* Calendar Grid */}
            <div className="grid grid-cols-7 gap-1 mb-2">
              {["S", "M", "T", "W", "T", "F", "S"].map((day, index) => (
                <div
                  key={`day-label-${index}`}
                  className="text-xs font-medium text-purple-600 text-center py-1"
                >
                  {day}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-1">
              {calendarDays.map((day, index) => {
                if (day === null) {
                  return <div key={`empty-${index}`} className="h-8"></div>;
                }
                return (
                  <button
                    key={day}
                    onClick={() => selectDate(day)}
                    className={`h-8 w-8 rounded text-xs font-medium transition-colors ${
                      isToday(day)
                        ? "bg-purple-500 text-white font-bold"
                        : isSelected(day)
                        ? "bg-purple-600 text-white"
                        : isHolidayDate(day)
                        ? "bg-red-100 text-red-700 hover:bg-red-200 font-semibold"
                        : "text-gray-700 hover:bg-purple-50"
                    }`}
                    title={isHolidayDate(day) ? "Holiday" : undefined}
                  >
                    {day}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Main Calendar View */}
        <div className="flex-1 flex flex-col overflow-hidden bg-white">
          {/* Time Column and Day View */}
          <div
            className="flex-1 overflow-y-auto relative"
            style={{ height: "700px" }}
          >
            {/* Time Slots Container */}
            <div className="relative" style={{ minHeight: "700px" }}>
              {/* Time Labels Column */}
              <div className="absolute left-0 top-0 w-20 border-r border-purple-200 bg-purple-50">
                <div
                  className="border-b border-purple-200 flex items-center justify-end pr-2"
                  style={{ height: "100px" }}
                >
                  <span className="text-sm text-purple-700 font-medium">
                    GMT+08
                  </span>
                </div>
                {timeSlots.map((slot) => (
                  <div
                    key={slot.hour}
                    className="border-b border-purple-200 flex items-start justify-end pr-2"
                    style={{ height: "100px" }}
                  >
                    <span className="text-sm text-purple-700 font-medium">
                      {slot.label}
                    </span>
                  </div>
                ))}
              </div>

              {/* Appointments Container */}
              <div
                className={`ml-20 relative calendar-container ${
                  isCurrentDayBusy || isWeekend || currentDateHoliday
                    ? "bg-gray-100"
                    : "bg-white"
                }`}
                style={{ minHeight: "700px" }}
              >
                {/* Busy Day Overlay */}
                {isCurrentDayBusy && !isWeekend && !currentDateHoliday && (
                  <div className="absolute inset-0 bg-gray-200/40 z-0 pointer-events-none">
                    <div className="absolute inset-0 flex items-center justify-center">
                      <div className="bg-white/80 px-4 py-2 rounded-lg shadow-md">
                        <p className="text-sm font-medium text-gray-600">
                          This date is busy
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {/* Weekend Overlay */}
                {isWeekend && !isCurrentDayBusy && !currentDateHoliday && (
                  <div className="absolute inset-0 bg-gray-200/40 z-0 pointer-events-none">
                    <div className="absolute inset-0 flex items-center justify-center">
                      <div className="bg-white/80 px-4 py-2 rounded-lg shadow-md">
                        <p className="text-sm font-medium text-gray-600">
                          Not available during weekends
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {/* Holiday Overlay */}
                {currentDateHoliday && !isCurrentDayBusy && !isWeekend && (
                  <div className="absolute inset-0 bg-gray-200/40 z-0 pointer-events-none">
                    <div className="absolute inset-0 flex items-center justify-center">
                      <div className="bg-white/80 px-4 py-2 rounded-lg shadow-md">
                        <p className="text-sm font-medium text-gray-600">
                          {currentDateHoliday} - No appointments available
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {/* GMT+08 Grid Line (aligns with time labels) */}
                <div
                  className="border-b border-gray-200"
                  style={{ height: "100px" }}
                ></div>
                {/* Hour Grid Lines - one for each time slot */}
                {timeSlots.map((slot) => (
                  <div
                    key={`grid-${slot.hour}`}
                    className="border-b border-gray-200"
                    style={{ height: "100px" }}
                  ></div>
                ))}

                {/* Lunch Break Indicator (12:00 PM - 1:00 PM) */}
                {!isCurrentDayBusy && !isWeekend && !currentDateHoliday && (
                  <div
                    className="absolute left-0 right-0 bg-amber-50/60 border-y border-amber-200 z-0 pointer-events-none"
                    style={{
                      top: "400px", // (12 - 9) * 100px + 100px GMT offset = 400px (12 PM)
                      height: "100px", // 1 hour height
                    }}
                  >
                    <div className="absolute inset-0 flex items-center justify-center">
                      <div className="bg-amber-100/90 px-3 py-1 rounded-md border border-amber-300">
                        <p className="text-xs font-semibold text-amber-800">
                          🍽️ Lunch Break (12:00 PM - 1:00 PM)
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {/* Busy Time Slot Blocks */}
                {!isCurrentDayBusy &&
                  !isWeekend &&
                  !currentDateHoliday &&
                  Array.isArray(busyTimeSlots) &&
                  busyTimeSlots.length > 0 &&
                  busyTimeSlots.map((busySlot) => {
                    const position = getBusyTimeSlotPosition(busySlot);
                    return (
                      <div
                        key={busySlot.id}
                        className="absolute left-2 right-2 bg-gray-600 border-2 border-gray-800 rounded-md cursor-pointer hover:bg-gray-700 transition-colors shadow-lg"
                        style={{ ...position, zIndex: 15 }}
                        title={`Busy: ${formatTime(
                          busySlot.startTime
                        )} - ${formatTime(busySlot.endTime)}`}
                        onClick={() => {
                          if (
                            window.confirm(
                              `Remove busy time slot from ${formatTime(
                                busySlot.startTime
                              )} to ${formatTime(busySlot.endTime)}?`
                            )
                          ) {
                            handleUnmarkTimeSlotAsBusy(busySlot.id);
                          }
                        }}
                      >
                        <div className="flex items-center justify-between h-full px-2">
                          <div className="flex items-center gap-2">
                            <div className="w-2 h-2 rounded-full bg-gray-700"></div>
                            <p className="text-xs font-semibold text-white">
                              Busy: {formatTime(busySlot.startTime)} -{" "}
                              {formatTime(busySlot.endTime)}
                            </p>
                          </div>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              if (
                                window.confirm(
                                  `Remove busy time slot from ${formatTime(
                                    busySlot.startTime
                                  )} to ${formatTime(busySlot.endTime)}?`
                                )
                              ) {
                                handleUnmarkTimeSlotAsBusy(busySlot.id);
                              }
                            }}
                            className="text-white hover:text-red-200 transition-colors"
                          >
                            <XCircle className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    );
                  })}

                {/* Appointment Blocks */}
                {getAppointmentsForDate.map((appointment) => {
                  const position = getAppointmentPosition(appointment);
                  const color = getAppointmentColor(appointment.id);
                  return (
                    <motion.div
                      key={appointment.id}
                      ref={(el) =>
                        (appointmentRefs.current[appointment.id] = el)
                      }
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      onMouseEnter={(e) =>
                        handleAppointmentHover(appointment, e)
                      }
                      onMouseLeave={handleAppointmentLeave}
                      className={`absolute left-2 right-2 ${color.bg} text-white rounded-md p-2 shadow-sm z-10 cursor-pointer ${color.hover} transition-colors border-l-4 ${color.border}`}
                      style={position}
                    >
                      <div className="flex items-start gap-2 h-full">
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-semibold truncate">
                            {formatTime(appointment.appointmentStartTime)} -{" "}
                            {formatTime(appointment.appointmentEndTime)}
                          </p>
                        </div>
                      </div>
                    </motion.div>
                  );
                })}

                {/* Hover Popup Dialog */}
                <AnimatePresence>
                  {hoveredAppointment && (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.9, y: -10 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.9, y: -10 }}
                      transition={{
                        duration: 0.2,
                        ease: "easeOut",
                      }}
                      className="absolute bg-white rounded-lg shadow-xl border border-gray-200 z-50 p-4 w-96 max-w-sm"
                      style={{
                        left: `${popupPosition.x}px`,
                        top: `${popupPosition.y}px`,
                      }}
                      onMouseEnter={() =>
                        setHoveredAppointment(hoveredAppointment)
                      }
                      onMouseLeave={handleAppointmentLeave}
                    >
                      {/* Arrow pointer - position based on popup side */}
                      {popupSide === "right" && (
                        <div className="absolute -left-2 top-4 w-4 h-4 bg-white border-l border-b border-gray-200 transform rotate-45"></div>
                      )}
                      {popupSide === "left" && (
                        <div className="absolute -right-2 top-4 w-4 h-4 bg-white border-r border-t border-gray-200 transform rotate-45"></div>
                      )}
                      {popupSide === "bottom" && (
                        <div className="absolute left-1/2 -top-2 w-4 h-4 bg-white border-l border-t border-gray-200 transform -translate-x-1/2 rotate-45"></div>
                      )}

                      {/* Appointment Details */}
                      <div className="space-y-3">
                        {/* Time */}
                        <div className="flex items-start gap-2">
                          <Clock className="w-4 h-4 text-purple-600 flex-shrink-0 mt-0.5" />
                          <div>
                            <p className="text-xs text-gray-500 mb-0.5">Time</p>
                            <p className="text-sm font-semibold text-gray-900">
                              {formatTime(
                                hoveredAppointment.appointmentStartTime
                              )}{" "}
                              -{" "}
                              {formatTime(
                                hoveredAppointment.appointmentEndTime
                              )}
                            </p>
                          </div>
                        </div>

                        {/* Date */}
                        <div className="flex items-start gap-2">
                          <CalendarIcon className="w-4 h-4 text-purple-600 flex-shrink-0 mt-0.5" />
                          <div>
                            <p className="text-xs text-gray-500 mb-0.5">Date</p>
                            <p className="text-sm font-medium text-gray-900">
                              {formatDate(hoveredAppointment.appointmentDate)}
                            </p>
                          </div>
                        </div>

                        {/* Client Name */}
                        {(hoveredAppointment.fullName ||
                          hoveredAppointment.user?.fullName ||
                          hoveredAppointment.user?.email) && (
                          <div className="flex items-start gap-2">
                            <User className="w-4 h-4 text-purple-600 flex-shrink-0 mt-0.5" />
                            <div className="flex-1">
                              <p className="text-xs text-gray-500 mb-0.5">
                                Client
                              </p>
                              <p className="text-sm font-medium text-gray-900 break-words">
                                {hoveredAppointment.fullName ||
                                  hoveredAppointment.user?.fullName ||
                                  hoveredAppointment.user?.email ||
                                  "Guest"}
                              </p>
                            </div>
                          </div>
                        )}

                        {/* Email */}
                        {hoveredAppointment.user?.email && (
                          <div className="flex items-start gap-2">
                            <Mail className="w-4 h-4 text-purple-600 flex-shrink-0 mt-0.5" />
                            <div className="flex-1 min-w-0">
                              <p className="text-xs text-gray-500 mb-0.5">
                                Email
                              </p>
                              <p className="text-sm font-medium text-gray-900 truncate">
                                {hoveredAppointment.user.email}
                              </p>
                            </div>
                          </div>
                        )}

                        {/* Unit */}
                        {hoveredAppointment.unit?.name && (
                          <div className="flex items-start gap-2">
                            <Building2 className="w-4 h-4 text-purple-600 flex-shrink-0 mt-0.5" />
                            <div className="flex-1">
                              <p className="text-xs text-gray-500 mb-0.5">
                                Unit
                              </p>
                              <p className="text-sm font-medium text-gray-900 break-words">
                                {hoveredAppointment.unit.name}
                              </p>
                            </div>
                          </div>
                        )}

                        {/* Agenda/Particulars */}
                        <div className="flex items-start gap-2">
                          <FileText className="w-4 h-4 text-purple-600 flex-shrink-0 mt-0.5" />
                          <div className="flex-1">
                            <p className="text-xs text-gray-500 mb-0.5">
                              Agenda
                            </p>
                            <p className="text-sm text-gray-900 whitespace-pre-wrap break-words">
                              {hoveredAppointment.agenda || "N/A"}
                            </p>
                          </div>
                        </div>

                        {/* Status */}
                        <div className="pt-2 border-t border-gray-200">
                          <div className="flex items-center gap-2">
                            <span
                              className={`px-2 py-1 rounded-full text-xs font-medium ${
                                hoveredAppointment.appointmentStatus ===
                                "approved"
                                  ? "bg-green-100 text-green-700"
                                  : hoveredAppointment.appointmentStatus ===
                                    "rejected"
                                  ? "bg-red-100 text-red-700"
                                  : "bg-yellow-100 text-yellow-700"
                              }`}
                            >
                              {hoveredAppointment.appointmentStatus ||
                                "pending"}
                            </span>
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Appointments Section */}
      <div
        className="border-t border-purple-200 bg-white flex flex-col flex-shrink-0"
        style={{ maxHeight: "300px" }}
      >
        {/* Appointments Header */}
        <div className="bg-gradient-to-r from-purple-600 to-purple-700 px-4 py-3 shadow-md flex-shrink-0">
          <div className="flex items-center gap-2">
            <Clock className="w-5 h-5 text-white" />
            <h3 className="text-base font-semibold text-white">
              Appointments (
              {currentDate.toLocaleDateString("en-US", {
                month: "short",
                day: "numeric",
                year: "numeric",
              })}
              )
            </h3>
          </div>
        </div>
        {/* Appointments Content */}
        <div className="px-4 py-4 overflow-y-auto flex-1">
          {getAppointmentsForDate.length === 0 ? (
            <p className="text-xs text-gray-500 text-center py-4">
              No appointments for this date
            </p>
          ) : (
            <div className="space-y-2">
              {getAppointmentsForDate.map((appointment) => (
                <div
                  key={appointment.id}
                  className="p-3 bg-gray-50 rounded-lg border border-gray-200 hover:bg-gray-100 transition-colors"
                >
                  <div className="flex items-start gap-3">
                    <div className="w-2 h-2 rounded-full bg-purple-600 mt-1.5 flex-shrink-0"></div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-semibold text-gray-800 mb-1">
                        {formatTime(appointment.appointmentStartTime)} -{" "}
                        {formatTime(appointment.appointmentEndTime)}
                      </p>
                      <p className="text-xs text-gray-700 font-medium mb-0.5">
                        {appointment.fullName ||
                          appointment.user?.fullName ||
                          "Guest"}
                      </p>
                      <p className="text-xs text-gray-600">
                        {appointment.unit?.name || "N/A"}
                      </p>
                      {appointment.agenda && (
                        <p className="text-xs text-gray-500 mt-1 line-clamp-2">
                          {appointment.agenda}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Holidays Section */}
      <div
        className="border-t border-purple-200 bg-white flex flex-col flex-shrink-0"
        style={{ maxHeight: "300px" }}
      >
        {/* Holidays Header */}
        <div className="bg-gradient-to-r from-purple-600 to-purple-700 px-4 py-3 shadow-md flex-shrink-0">
          <div className="flex items-center gap-2">
            <CalendarIcon className="w-5 h-5 text-white" />
            <h3 className="text-base font-semibold text-white">
              Holidays ({currentDate.getFullYear()})
            </h3>
          </div>
        </div>
        {/* Holidays Content */}
        <div className="px-4 py-4 overflow-y-auto flex-1">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2">
            {getAllHolidaysForYear.map((holiday, index) => {
              const isCurrentHoliday =
                holiday.date.toDateString() === currentDate.toDateString();
              return (
                <div
                  key={index}
                  className={`p-2 rounded-lg border ${
                    isCurrentHoliday
                      ? "bg-purple-100 border-purple-300"
                      : "bg-gray-50 border-gray-200"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex-1 min-w-0">
                      <p
                        className={`text-xs font-medium ${
                          isCurrentHoliday ? "text-purple-700" : "text-gray-700"
                        }`}
                      >
                        {holiday.name}
                      </p>
                      <p
                        className={`text-xs mt-0.5 ${
                          isCurrentHoliday ? "text-purple-600" : "text-gray-500"
                        }`}
                      >
                        {holiday.date.toLocaleDateString("en-US", {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                        })}
                      </p>
                    </div>
                    {isCurrentHoliday && (
                      <div className="w-2 h-2 rounded-full bg-purple-600 ml-2 flex-shrink-0"></div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Mark Time Slot as Busy Modal */}
      <AnimatePresence>
        {showTimeSlotModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            onClick={() => {
              setShowTimeSlotModal(false);
              setTimeSlotStart("");
              setTimeSlotEnd("");
              setSelectedTimeSlot(null);
            }}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-lg shadow-xl p-6 w-full max-w-md"
              onClick={(e) => e.stopPropagation()}
            >
              <h3 className="text-lg font-semibold text-gray-800 mb-4">
                Mark Time Slot as Busy
              </h3>
              <p className="text-sm text-gray-600 mb-4">
                Select a time range to mark as busy. Appointments cannot be
                scheduled during this time.
              </p>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Start Time
                  </label>
                  <input
                    type="time"
                    value={timeSlotStart}
                    onChange={(e) => setTimeSlotStart(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                    min="09:00"
                    max="14:00"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    End Time
                  </label>
                  <input
                    type="time"
                    value={timeSlotEnd}
                    onChange={(e) => setTimeSlotEnd(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                    min="09:00"
                    max="14:00"
                  />
                </div>
              </div>

              <div className="flex items-center gap-3 mt-6">
                <button
                  onClick={handleMarkTimeSlotAsBusy}
                  className="flex-1 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors font-medium"
                >
                  Mark as Busy
                </button>
                <button
                  onClick={() => {
                    setShowTimeSlotModal(false);
                    setTimeSlotStart("");
                    setTimeSlotEnd("");
                    setSelectedTimeSlot(null);
                  }}
                  className="flex-1 px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors font-medium"
                >
                  Cancel
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
