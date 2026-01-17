import { useState, useMemo } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

/**
 * Calculate Easter date (simplified algorithm)
 */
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

/**
 * Get holiday name for a date (Philippine holidays)
 */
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

/**
 * Custom Datepicker Component
 * @param {Date} value - Selected date
 * @param {function} onChange - Callback when date is selected
 * @param {Date} minDate - Minimum selectable date
 * @param {Date} maxDate - Maximum selectable date
 * @param {Set|Array} busyDays - Set or array of busy dates (YYYY-MM-DD format strings or Date objects)
 */
export default function DatepickerComponent({
  value = null,
  onChange,
  minDate = null,
  maxDate = null,
  busyDays = null,
}) {
  const [currentMonth, setCurrentMonth] = useState(() => {
    const date = value || new Date();
    return new Date(date.getFullYear(), date.getMonth(), 1);
  });

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const monthNames = [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
  ];

  const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

  const getDaysInMonth = (date) => {
    return new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  };

  const getFirstDayOfMonth = (date) => {
    return new Date(date.getFullYear(), date.getMonth(), 1).getDay();
  };

  // Normalize busy days to a Set of date strings (YYYY-MM-DD)
  const busyDaysSet = useMemo(() => {
    if (!busyDays) return new Set();
    const set = new Set();
    const normalizeDate = (d) => {
      if (typeof d === "string") {
        // If it's already YYYY-MM-DD format, use it
        if (d.match(/^\d{4}-\d{2}-\d{2}/)) {
          return d.split("T")[0];
        }
        // Otherwise parse it
        const date = new Date(d);
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, "0");
        const day = String(date.getDate()).padStart(2, "0");
        return `${year}-${month}-${day}`;
      }
      if (d instanceof Date) {
        const year = d.getFullYear();
        const month = String(d.getMonth() + 1).padStart(2, "0");
        const day = String(d.getDate()).padStart(2, "0");
        return `${year}-${month}-${day}`;
      }
      return null;
    };

    if (Array.isArray(busyDays)) {
      busyDays.forEach((d) => {
        const normalized = normalizeDate(d);
        if (normalized) set.add(normalized);
      });
    } else if (busyDays instanceof Set) {
      busyDays.forEach((d) => {
        const normalized = normalizeDate(d);
        if (normalized) set.add(normalized);
      });
    }

    return set;
  }, [busyDays]);

  const isDateDisabled = (date) => {
    const dateToCheck = new Date(date);
    dateToCheck.setHours(0, 0, 0, 0);

    // Check min/max date
    if (minDate) {
      const min = new Date(minDate);
      min.setHours(0, 0, 0, 0);
      if (dateToCheck < min) return true;
    }
    if (maxDate) {
      const max = new Date(maxDate);
      max.setHours(0, 0, 0, 0);
      if (dateToCheck > max) return true;
    }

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
    if (busyDaysSet.has(dateStr)) {
      return true; // Disable busy days
    }

    return false;
  };

  const isDateSelected = (date) => {
    if (!value) return false;
    const selected = new Date(value);
    selected.setHours(0, 0, 0, 0);
    date.setHours(0, 0, 0, 0);
    return selected.getTime() === date.getTime();
  };

  const isToday = (date) => {
    const todayDate = new Date();
    todayDate.setHours(0, 0, 0, 0);
    date.setHours(0, 0, 0, 0);
    return todayDate.getTime() === date.getTime();
  };

  const handleDateClick = (day, isCurrentMonth, date) => {
    if (!isCurrentMonth) return; // Don't allow clicking on dates from other months

    // Use the date object passed in to ensure correct date
    const selectedDate = new Date(date);
    selectedDate.setHours(0, 0, 0, 0);

    if (!isDateDisabled(selectedDate) && onChange) {
      onChange(selectedDate);
    }
  };

  const handlePreviousMonth = () => {
    setCurrentMonth(
      new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1, 1)
    );
  };

  const handleNextMonth = () => {
    setCurrentMonth(
      new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 1)
    );
  };

  const handleClear = () => {
    if (onChange) {
      onChange(null);
    }
  };

  const daysInMonth = getDaysInMonth(currentMonth);
  const firstDay = getFirstDayOfMonth(currentMonth);
  const days = [];

  // Previous month's trailing days
  const prevMonth = new Date(
    currentMonth.getFullYear(),
    currentMonth.getMonth() - 1,
    1
  );
  const daysInPrevMonth = getDaysInMonth(prevMonth);
  for (let i = firstDay - 1; i >= 0; i--) {
    const day = daysInPrevMonth - i;
    const date = new Date(prevMonth.getFullYear(), prevMonth.getMonth(), day);
    days.push({ day, date, isCurrentMonth: false });
  }

  // Current month's days
  for (let day = 1; day <= daysInMonth; day++) {
    const date = new Date(
      currentMonth.getFullYear(),
      currentMonth.getMonth(),
      day
    );
    days.push({ day, date, isCurrentMonth: true });
  }

  // Next month's leading days
  const totalCells = 42; // 6 rows × 7 days
  const remainingDays = totalCells - days.length;
  for (let day = 1; day <= remainingDays; day++) {
    const date = new Date(
      currentMonth.getFullYear(),
      currentMonth.getMonth() + 1,
      day
    );
    days.push({ day, date, isCurrentMonth: false });
  }

  return (
    <div className="w-full">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <button
          type="button"
          onClick={handlePreviousMonth}
          className="p-1 hover:bg-gray-100 rounded transition-colors"
          aria-label="Previous month"
        >
          <ChevronLeft className="w-5 h-5 text-gray-600" />
        </button>
        <h3 className="text-lg font-semibold text-gray-800">
          {monthNames[currentMonth.getMonth()]} {currentMonth.getFullYear()}
        </h3>
        <button
          type="button"
          onClick={handleNextMonth}
          className="p-1 hover:bg-gray-100 rounded transition-colors"
          aria-label="Next month"
        >
          <ChevronRight className="w-5 h-5 text-gray-600" />
        </button>
      </div>

      {/* Days of week header */}
      <div className="grid grid-cols-7 gap-1 mb-2">
        {dayNames.map((day) => (
          <div
            key={day}
            className="text-center text-sm font-semibold text-gray-700 py-2"
          >
            {day}
          </div>
        ))}
      </div>

      {/* Calendar grid */}
      <div className="grid grid-cols-7 gap-1">
        {days.map(({ day, date, isCurrentMonth }, index) => {
          const disabled = isDateDisabled(date);
          const selected = isDateSelected(date);
          const todayDate = isToday(date);
          const isWeekend = date.getDay() === 0 || date.getDay() === 6;
          const isHoliday = getHolidayName(date) !== null;
          const year = date.getFullYear();
          const month = String(date.getMonth() + 1).padStart(2, "0");
          const dayStr = String(date.getDate()).padStart(2, "0");
          const dateStr = `${year}-${month}-${dayStr}`;
          const isBusy = busyDaysSet.has(dateStr);

          return (
            <button
              key={index}
              type="button"
              onClick={() => handleDateClick(day, isCurrentMonth, date)}
              disabled={disabled || !isCurrentMonth}
              className={`
                aspect-square flex items-center justify-center text-sm font-semibold rounded-lg transition-colors
                ${
                  !isCurrentMonth
                    ? "text-gray-300 cursor-default"
                    : disabled
                    ? "bg-gray-200 text-gray-400 cursor-not-allowed"
                    : selected
                    ? "bg-purple-600 text-white hover:bg-purple-700"
                    : todayDate
                    ? "bg-purple-100 text-purple-700 hover:bg-purple-200"
                    : "text-gray-700 hover:bg-gray-100"
                }
              `}
              title={
                disabled && isCurrentMonth
                  ? isWeekend
                    ? "Not available during weekends"
                    : isHoliday
                    ? `${getHolidayName(date)} - No appointments available`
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

      {/* Clear button */}
      {value && (
        <div className="mt-4 flex justify-end">
          <button
            type="button"
            onClick={handleClear}
            className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
          >
            Clear
          </button>
        </div>
      )}
    </div>
  );
}
