import { useState, useEffect, useCallback } from "react";
import { useAuth } from "../../contexts/AuthContext";
import MainLayout from "../../layouts/MainLayout";
import Dashboard from "../Client/Dashboard";
import UsersManagement from "./UsersManagement";
import Appointments from "./Appointments";
import Schedules from "./Schedules";
import Calendar from "./Calendar";
import { getAllAppointments } from "../../services/appointment-service";
import { useToast } from "../../contexts/ToastContext";

export default function AdminDashboard() {
  const { user, profile } = useAuth();
  const { showError } = useToast();
  const [activePage, setActivePage] = useState("dashboard");
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchAppointments = useCallback(async () => {
    try {
      setLoading(true);
      // Fetch ALL appointments for admin (no userId filter)
      const result = await getAllAppointments({
        isDeleted: false,
      });

      if (result.success) {
        setAppointments(result.data || []);
      }
    } catch (error) {
      console.error("Error fetching appointments:", error);
      showError("Failed to load appointments");
    } finally {
      setLoading(false);
    }
  }, [showError]);

  useEffect(() => {
    if (user?.id) {
      fetchAppointments();
    }
  }, [user, fetchAppointments]);

  // Calculate pending appointments count for notifications
  const pendingCount = appointments.filter(
    (apt) => apt.appointmentStatus === "pending"
  ).length;

  const handlePageChange = (page) => {
    setActivePage(page);
  };

  const renderPageContent = () => {
    switch (activePage) {
      case "dashboard":
        return <Dashboard appointments={appointments} loading={loading} />;
      case "appointments":
        return (
          <Appointments
            appointments={appointments}
            onRefresh={fetchAppointments}
          />
        );
      case "schedules":
        return (
          <Schedules
            appointments={appointments}
            loading={loading}
            onRefresh={fetchAppointments}
          />
        );
      case "my-accounts":
        return <UsersManagement />;
      case "calendar":
        return (
          <Calendar
            appointments={appointments}
            loading={loading}
          />
        );
      default:
        return <Dashboard appointments={appointments} loading={loading} />;
    }
  };

  return (
    <MainLayout
      activePage={activePage}
      onPageChange={handlePageChange}
      pendingAppointmentsCount={pendingCount}
    >
      {renderPageContent()}
    </MainLayout>
  );
}
