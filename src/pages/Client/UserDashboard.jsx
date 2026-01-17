import { useState, useEffect } from "react";
import { useAuth } from "../../contexts/AuthContext";
import MainLayout from "../../layouts/MainLayout";
import Dashboard from "./Dashboard";
import { getAllAppointments } from "../../services/appointment-service";
import { useToast } from "../../contexts/ToastContext";

export default function UserDashboard() {
  const { user, profile } = useAuth();
  const { showError } = useToast();
  const [activePage, setActivePage] = useState("dashboard");
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAppointments = async () => {
      try {
        setLoading(true);
        // Fetch appointments for the logged-in user
        const result = await getAllAppointments({
          userId: user?.id,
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
    };

    if (user?.id) {
      fetchAppointments();
    }
  }, [user, showError]);

  // Calculate pending appointments count for notifications (for admins, but we'll pass 0 for users)
  const pendingCount = 0; // Regular users don't need pending count notifications

  const handlePageChange = (page) => {
    setActivePage(page);
  };

  const renderPageContent = () => {
    switch (activePage) {
      case "dashboard":
        return <Dashboard appointments={appointments} loading={loading} />;
      case "appointments":
        return (
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-2xl font-bold text-gray-800 mb-4">
              My Appointments
            </h2>
            <p className="text-gray-600">Appointments page coming soon...</p>
          </div>
        );
      case "schedules":
        return (
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-2xl font-bold text-gray-800 mb-4">Schedules</h2>
            <p className="text-gray-600">Schedules page coming soon...</p>
          </div>
        );
      case "my-accounts":
        return (
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-2xl font-bold text-gray-800 mb-4">
              My Accounts
            </h2>
            <p className="text-gray-600">My Accounts page coming soon...</p>
          </div>
        );
      case "calendar":
        return (
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-2xl font-bold text-gray-800 mb-4">Calendar</h2>
            <p className="text-gray-600">Calendar page coming soon...</p>
          </div>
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
