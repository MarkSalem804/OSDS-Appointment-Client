import { useState } from "react";
import { motion } from "framer-motion";
import { Button, Label, TextInput, Textarea, Card } from "flowbite-react";
import { useAuth } from "../contexts/AuthContext";

export default function BookAppointment({ onSuccess }) {
  const { user } = useAuth();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [date, setDate] = useState("");
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    if (!user) {
      setError("You must be logged in to book an appointment");
      setLoading(false);
      return;
    }

    if (startTime >= endTime) {
      setError("End time must be after start time");
      setLoading(false);
      return;
    }

    try {
      // Check for conflicts in localStorage
      const storedAppointments = localStorage.getItem("appointments");
      const existingAppointments = storedAppointments
        ? JSON.parse(storedAppointments)
        : [];

      const hasConflict = existingAppointments.some(
        (apt) =>
          apt.appointment_date === date &&
          apt.status !== "cancelled" &&
          ((startTime >= apt.start_time && startTime < apt.end_time) ||
            (endTime > apt.start_time && endTime <= apt.end_time) ||
            (startTime <= apt.start_time && endTime >= apt.end_time))
      );

      if (hasConflict) {
        setError(
          "This time slot is already booked. Please choose another time."
        );
        setLoading(false);
        return;
      }

      // Create new appointment
      const newAppointment = {
        id: `apt_${Date.now()}`,
        user_id: user.id,
        title,
        description,
        appointment_date: date,
        start_time: startTime,
        end_time: endTime,
        status: "pending",
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      // Save to localStorage
      existingAppointments.push(newAppointment);
      localStorage.setItem(
        "appointments",
        JSON.stringify(existingAppointments)
      );

      // Reset form
      setTitle("");
      setDescription("");
      setDate("");
      setStartTime("");
      setEndTime("");
      onSuccess();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to book appointment"
      );
    } finally {
      setLoading(false);
    }
  };

  const today = new Date().toISOString().split("T")[0];

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
    >
      <Card>
        <h3 className="text-2xl font-bold mb-4 text-gray-800">
          Book New Appointment
        </h3>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div>
            <Label htmlFor="title" value="Appointment Title" />
            <TextInput
              id="title"
              type="text"
              placeholder="Meeting with..."
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
          </div>

          <div>
            <Label htmlFor="description" value="Description" />
            <Textarea
              id="description"
              placeholder="Add details about the appointment..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
            />
          </div>

          <div>
            <Label htmlFor="date" value="Date" />
            <TextInput
              id="date"
              type="date"
              min={today}
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="startTime" value="Start Time" />
              <TextInput
                id="startTime"
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                required
              />
            </div>

            <div>
              <Label htmlFor="endTime" value="End Time" />
              <TextInput
                id="endTime"
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                required
              />
            </div>
          </div>

          {error && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="alert alert-error"
            >
              <span>{error}</span>
            </motion.div>
          )}

          <Button type="submit" disabled={loading} className="w-full">
            {loading ? "Booking..." : "Book Appointment"}
          </Button>
        </form>
      </Card>
    </motion.div>
  );
}
