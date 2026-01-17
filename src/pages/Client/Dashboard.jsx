import { useState, useMemo } from "react";
import { motion } from "framer-motion";
import { Card } from "flowbite-react";
import {
  Calendar,
  Clock,
  Users,
  CheckCircle,
  XCircle,
  AlertCircle,
  FileText,
} from "lucide-react";
import CalendarView from "../../components/CalendarView";
import AppointmentPieChart from "../../components/PieChart";
import { mockAppointments } from "../../data/mockAppointments";

export default function Dashboard({ appointments = [], loading = false }) {
  const [filterPeriod, setFilterPeriod] = useState("month"); // day, week, month, year

  // Filter appointments based on selected period
  const filteredAppointments = useMemo(() => {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    return appointments.filter((apt) => {
      const aptDate = new Date(apt.appointmentDate);
      const aptDateOnly = new Date(
        aptDate.getFullYear(),
        aptDate.getMonth(),
        aptDate.getDate()
      );

      switch (filterPeriod) {
        case "day": {
          return aptDateOnly.getTime() === today.getTime();
        }
        case "week": {
          const weekStart = new Date(today);
          weekStart.setDate(today.getDate() - today.getDay()); // Sunday
          const weekEnd = new Date(weekStart);
          weekEnd.setDate(weekStart.getDate() + 6); // Saturday
          return aptDateOnly >= weekStart && aptDateOnly <= weekEnd;
        }
        case "month": {
          return (
            aptDate.getMonth() === now.getMonth() &&
            aptDate.getFullYear() === now.getFullYear()
          );
        }
        case "year": {
          return aptDate.getFullYear() === now.getFullYear();
        }
        default:
          return true;
      }
    });
  }, [appointments, filterPeriod]);

  // Calculate statistics from filtered appointments
  const urgentAppointments = filteredAppointments.filter(
    (apt) => apt.appointmentStatus === "pending"
  ).length;
  const scheduledAppointments = filteredAppointments.filter(
    (apt) => apt.appointmentStatus === "approved"
  ).length;
  const movedAppointments = filteredAppointments.filter(
    (apt) => apt.appointmentStatus === "rejected"
  ).length;

  const totalFiltered = filteredAppointments.length;
  const maxValue = Math.max(
    urgentAppointments,
    scheduledAppointments,
    movedAppointments,
    1
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="loading loading-spinner loading-lg"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Calendar View - Will filter internally based on user role */}
      <CalendarView appointments={appointments} />

      {/* Summary Section */}
      <Card className="bg-gray-800 border-0">
        <div className="mb-6">
          <h2 className="text-xl font-semibold text-white text-center mb-4">
            Summary of Appointments
          </h2>
          {/* Filter Buttons */}
          <div className="flex items-center justify-center gap-2">
            <button
              onClick={() => setFilterPeriod("day")}
              className={`px-3 py-1 rounded-lg text-sm font-medium transition-colors ${
                filterPeriod === "day"
                  ? "bg-purple-600 text-white"
                  : "bg-gray-700 text-gray-300 hover:bg-gray-600"
              }`}
            >
              Day
            </button>
            <button
              onClick={() => setFilterPeriod("week")}
              className={`px-3 py-1 rounded-lg text-sm font-medium transition-colors ${
                filterPeriod === "week"
                  ? "bg-purple-600 text-white"
                  : "bg-gray-700 text-gray-300 hover:bg-gray-600"
              }`}
            >
              Week
            </button>
            <button
              onClick={() => setFilterPeriod("month")}
              className={`px-3 py-1 rounded-lg text-sm font-medium transition-colors ${
                filterPeriod === "month"
                  ? "bg-purple-600 text-white"
                  : "bg-gray-700 text-gray-300 hover:bg-gray-600"
              }`}
            >
              Month
            </button>
            <button
              onClick={() => setFilterPeriod("year")}
              className={`px-3 py-1 rounded-lg text-sm font-medium transition-colors ${
                filterPeriod === "year"
                  ? "bg-purple-600 text-white"
                  : "bg-gray-700 text-gray-300 hover:bg-gray-600"
              }`}
            >
              Year
            </button>
          </div>
        </div>

        <div className="space-y-4">
          {/* Urgent */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-white" />
                <p className="text-sm text-white">Urgent</p>
              </div>
              <p className="text-sm text-white">
                <span className="text-green-400 font-bold">
                  {urgentAppointments}
                </span>{" "}
                out of {totalFiltered}
              </p>
            </div>
            <div className="w-full bg-gray-700 rounded-full h-2.5 overflow-hidden">
              <div
                className="bg-red-500 h-2.5 rounded-full transition-all duration-300"
                style={{
                  width: `${
                    totalFiltered > 0
                      ? (urgentAppointments / totalFiltered) * 100
                      : 0
                  }%`,
                }}
              ></div>
            </div>
          </div>

          {/* Separator */}
          <div className="border-t border-dashed border-gray-600"></div>

          {/* Scheduled */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <CheckCircle className="w-4 h-4 text-white" />
                <p className="text-sm text-white">Scheduled</p>
              </div>
              <p className="text-sm text-white">
                <span className="text-green-400 font-bold">
                  {scheduledAppointments}
                </span>{" "}
                out of {totalFiltered}
              </p>
            </div>
            <div className="w-full bg-gray-700 rounded-full h-2.5 overflow-hidden">
              <div
                className="bg-green-500 h-2.5 rounded-full transition-all duration-300"
                style={{
                  width: `${
                    totalFiltered > 0
                      ? (scheduledAppointments / totalFiltered) * 100
                      : 0
                  }%`,
                }}
              ></div>
            </div>
          </div>

          {/* Separator */}
          <div className="border-t border-dashed border-gray-600"></div>

          {/* Moved */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-white" />
                <p className="text-sm text-white">Moved</p>
              </div>
              <p className="text-sm text-white">
                <span className="text-green-400 font-bold">
                  {movedAppointments}
                </span>{" "}
                out of {totalFiltered}
              </p>
            </div>
            <div className="w-full bg-gray-700 rounded-full h-2.5 overflow-hidden">
              <div
                className="bg-yellow-500 h-2.5 rounded-full transition-all duration-300"
                style={{
                  width: `${
                    totalFiltered > 0
                      ? (movedAppointments / totalFiltered) * 100
                      : 0
                  }%`,
                }}
              ></div>
            </div>
          </div>
        </div>

        {/* Pie Chart */}
        <div className="mt-8 pt-8 border-t border-gray-700">
          <AppointmentPieChart appointments={mockAppointments} />
        </div>
      </Card>
    </div>
  );
}
