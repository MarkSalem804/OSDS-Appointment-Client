import { motion } from "framer-motion";
import { Card, Badge, Button } from "flowbite-react";
import { Calendar, Clock, CheckCircle, XCircle, Clock3 } from "lucide-react";

export default function AppointmentCard({
  appointment,
  onStatusChange,
  isAdmin,
}) {
  const statusColors = {
    pending: "warning",
    confirmed: "info",
    cancelled: "failure",
    completed: "success",
  };

  const formatDate = (dateStr) => {
    return new Date(dateStr).toLocaleDateString("en-US", {
      weekday: "short",
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  const formatTime = (timeStr) => {
    return new Date(`2000-01-01T${timeStr}`).toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    });
  };

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
      transition={{ duration: 0.2 }}
    >
      <Card className="hover:shadow-lg transition-shadow">
        <div className="flex justify-between items-start mb-3">
          <h4 className="text-xl font-semibold text-gray-800">
            {appointment.title}
          </h4>
          <Badge color={statusColors[appointment.status]}>
            {appointment.status}
          </Badge>
        </div>

        {appointment.description && (
          <p className="text-gray-600 mb-4">{appointment.description}</p>
        )}

        <div className="space-y-2 mb-4">
          <div className="flex items-center text-gray-700">
            <Calendar className="w-4 h-4 mr-2" />
            <span>{formatDate(appointment.appointment_date)}</span>
          </div>

          <div className="flex items-center text-gray-700">
            <Clock className="w-4 h-4 mr-2" />
            <span>
              {formatTime(appointment.start_time)} -{" "}
              {formatTime(appointment.end_time)}
            </span>
          </div>
        </div>

        {isAdmin && onStatusChange && appointment.status === "pending" && (
          <div className="flex gap-2 mt-4">
            <Button
              size="sm"
              color="success"
              onClick={() => onStatusChange(appointment.id, "confirmed")}
            >
              <CheckCircle className="w-4 h-4 mr-1" />
              Confirm
            </Button>
            <Button
              size="sm"
              color="failure"
              onClick={() => onStatusChange(appointment.id, "cancelled")}
            >
              <XCircle className="w-4 h-4 mr-1" />
              Cancel
            </Button>
          </div>
        )}

        {isAdmin && onStatusChange && appointment.status === "confirmed" && (
          <Button
            size="sm"
            color="info"
            onClick={() => onStatusChange(appointment.id, "completed")}
            className="mt-4"
          >
            <Clock3 className="w-4 h-4 mr-1" />
            Mark as Completed
          </Button>
        )}
      </Card>
    </motion.div>
  );
}
