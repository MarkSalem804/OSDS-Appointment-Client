import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Menu, LogOut, Key, Eye, EyeOff, X } from "lucide-react";
import { useAuth } from "../contexts/AuthContext";
import {
  Dropdown,
  DropdownHeader,
  DropdownDivider,
  DropdownItem,
} from "flowbite-react";
import CustomSidebar from "../components/CustomSidebar";
import { changePassword } from "../services/user-service";
import { useToast } from "../contexts/ToastContext";

export default function MainLayout({
  children,
  activePage,
  onPageChange,
  pendingAppointmentsCount = 0,
}) {
  const { profile, user, signOut } = useAuth();
  const { showSuccess, showError } = useToast();
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [showChangePasswordModal, setShowChangePasswordModal] = useState(false);
  const [passwordData, setPasswordData] = useState({
    newPassword: "",
    confirmPassword: "",
  });
  const [showPasswords, setShowPasswords] = useState({
    new: false,
    confirm: false,
  });
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  const isAdmin = profile?.role === "admin";

  const handleChangePassword = async () => {
    // Reset errors
    setErrors({});

    // Validate
    if (!passwordData.newPassword) {
      setErrors({ newPassword: "New password is required" });
      return;
    }
    if (passwordData.newPassword.length < 6) {
      setErrors({ newPassword: "Password must be at least 6 characters" });
      return;
    }
    if (passwordData.newPassword !== passwordData.confirmPassword) {
      setErrors({ confirmPassword: "Passwords do not match" });
      return;
    }

    try {
      setLoading(true);
      // For admins, send null for currentPassword (backend will skip verification)
      const result = await changePassword(
        user?.id,
        null, // null for admins (backend skips current password verification)
        passwordData.newPassword
      );

      if (result.success) {
        showSuccess("Password changed successfully!");
        setShowChangePasswordModal(false);
        setPasswordData({
          newPassword: "",
          confirmPassword: "",
        });
        setErrors({});
      }
    } catch (error) {
      showError(error.message || "Failed to change password");
      setErrors({ general: error.message || "Failed to change password" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* Custom Sidebar */}
      <CustomSidebar
        activePage={activePage}
        onPageChange={onPageChange}
        isCollapsed={isSidebarCollapsed}
        isMobileMenuOpen={isMobileMenuOpen}
        onCloseMobile={() => setIsMobileMenuOpen(false)}
        pendingAppointmentsCount={pendingAppointmentsCount}
      />

      {/* Main Content Area */}
      <div
        className={`flex-1 transition-all duration-300 min-w-0 ${
          isSidebarCollapsed ? "lg:ml-0" : "lg:ml-64"
        }`}
      >
        {/* Top Header */}
        <header className="bg-gradient-to-r from-purple-600 to-purple-700 border-b border-purple-500 sticky top-0 z-30 shadow-md h-14 sm:h-16">
          <div className="px-2 sm:px-3 md:px-4 lg:px-6 xl:px-8 h-full">
            <div className="flex items-center justify-between h-full gap-1 sm:gap-2 min-w-0">
              {/* Left side - Menu button and Title */}
              <div className="flex items-center gap-1 sm:gap-2 md:gap-3 min-w-0 flex-1 overflow-hidden">
                {/* Mobile Menu Button */}
                <button
                  onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                  className="lg:hidden p-1.5 sm:p-2 rounded-lg hover:bg-purple-500 transition-colors flex-shrink-0"
                  aria-label="Toggle sidebar"
                >
                  <Menu className="w-5 h-5 text-white" />
                </button>

                {/* Desktop Sidebar Toggle */}
                <button
                  onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
                  className="hidden lg:block p-1.5 sm:p-2 rounded-lg hover:bg-purple-500 transition-colors flex-shrink-0"
                  aria-label="Toggle sidebar"
                >
                  <Menu className="w-5 h-5 text-white" />
                </button>

                <h1 className="text-sm sm:text-base md:text-lg lg:text-xl font-semibold text-white truncate min-w-0">
                  Appointment System
                </h1>
              </div>

              {/* Right side - Icons and User Profile */}
              <div className="flex items-center gap-0.5 sm:gap-1 md:gap-2 lg:gap-3 flex-shrink-0">
                {/* User Profile Dropdown */}
                <div className="flex items-center gap-1 sm:gap-2 md:gap-3 pl-1 sm:pl-2 md:pl-3 border-l border-purple-400">
                  <div className="text-right hidden lg:block">
                    <p className="text-xs sm:text-sm font-medium text-white truncate max-w-[100px] xl:max-w-[150px]">
                      {profile?.full_name || "User"}
                    </p>
                    <p className="text-xs text-purple-100 truncate max-w-[100px] xl:max-w-[150px]">
                      {profile?.email || "user@example.com"}
                    </p>
                  </div>
                  <Dropdown
                    label={
                      <div className="cursor-pointer">
                        <div className="w-7 h-7 sm:w-8 sm:h-8 md:w-9 md:h-9 lg:w-10 lg:h-10 rounded-full bg-white/20 backdrop-blur-sm border-2 border-white/30 flex items-center justify-center text-white font-semibold text-xs sm:text-sm md:text-base hover:bg-white/30 transition-colors flex-shrink-0">
                          {profile?.full_name?.charAt(0)?.toUpperCase() || "U"}
                        </div>
                      </div>
                    }
                    arrowIcon={false}
                    inline
                    placement="bottom-end"
                  >
                    <DropdownHeader>
                      <span className="block text-sm font-medium">
                        {profile?.full_name || "User"}
                      </span>
                      <span className="block truncate text-sm text-gray-500">
                        {profile?.email || "user@example.com"}
                      </span>
                    </DropdownHeader>
                    <DropdownDivider />
                    {isAdmin && (
                      <>
                        <DropdownItem
                          icon={Key}
                          onClick={() => setShowChangePasswordModal(true)}
                        >
                          Change Password
                        </DropdownItem>
                        <DropdownDivider />
                      </>
                    )}
                    <DropdownItem
                      icon={LogOut}
                      onClick={signOut}
                      className="text-red-600 hover:bg-red-50"
                    >
                      Sign Out
                    </DropdownItem>
                  </Dropdown>
                </div>
              </div>
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="p-4 sm:p-6 lg:p-8 overflow-x-hidden max-w-full min-w-0">
          {children}
        </main>
      </div>

      {/* Change Password Modal */}
      <AnimatePresence>
        {showChangePasswordModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/50 backdrop-blur-sm"
              onClick={() => setShowChangePasswordModal(false)}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative z-50 bg-white rounded-lg shadow-xl max-w-md w-full"
            >
              {/* Modal Header */}
              <div className="px-6 py-4 border-b border-gray-200">
                <div className="flex items-center justify-between">
                  <h3 className="text-xl font-semibold text-gray-900">
                    Change Password
                  </h3>
                  <button
                    onClick={() => setShowChangePasswordModal(false)}
                    className="p-1 hover:bg-gray-100 rounded-lg transition-colors"
                  >
                    <X className="w-5 h-5 text-gray-500" />
                  </button>
                </div>
              </div>

              {/* Modal Body */}
              <div className="px-6 py-4">
                {errors.general && (
                  <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
                    {errors.general}
                  </div>
                )}

                <div className="space-y-4">
                  {/* New Password */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5">
                      New Password
                    </label>
                    <div className="relative">
                      <input
                        type={showPasswords.new ? "text" : "password"}
                        value={passwordData.newPassword}
                        onChange={(e) =>
                          setPasswordData({
                            ...passwordData,
                            newPassword: e.target.value,
                          })
                        }
                        className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent ${
                          errors.newPassword
                            ? "border-red-500"
                            : "border-gray-300"
                        }`}
                        placeholder="Enter new password"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setShowPasswords({
                            ...showPasswords,
                            new: !showPasswords.new,
                          })
                        }
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                      >
                        {showPasswords.new ? (
                          <EyeOff className="w-5 h-5" />
                        ) : (
                          <Eye className="w-5 h-5" />
                        )}
                      </button>
                    </div>
                    {errors.newPassword && (
                      <p className="text-red-500 text-xs mt-1">
                        {errors.newPassword}
                      </p>
                    )}
                  </div>

                  {/* Confirm Password */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5">
                      Confirm New Password
                    </label>
                    <div className="relative">
                      <input
                        type={showPasswords.confirm ? "text" : "password"}
                        value={passwordData.confirmPassword}
                        onChange={(e) =>
                          setPasswordData({
                            ...passwordData,
                            confirmPassword: e.target.value,
                          })
                        }
                        className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent ${
                          errors.confirmPassword
                            ? "border-red-500"
                            : "border-gray-300"
                        }`}
                        placeholder="Confirm new password"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setShowPasswords({
                            ...showPasswords,
                            confirm: !showPasswords.confirm,
                          })
                        }
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                      >
                        {showPasswords.confirm ? (
                          <EyeOff className="w-5 h-5" />
                        ) : (
                          <Eye className="w-5 h-5" />
                        )}
                      </button>
                    </div>
                    {errors.confirmPassword && (
                      <p className="text-red-500 text-xs mt-1">
                        {errors.confirmPassword}
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* Modal Footer */}
              <div className="px-6 py-4 border-t border-gray-200 flex justify-end gap-3">
                <button
                  onClick={() => {
                    setShowChangePasswordModal(false);
                    setPasswordData({
                      newPassword: "",
                      confirmPassword: "",
                    });
                    setErrors({});
                  }}
                  className="px-4 py-2 bg-gray-200 text-gray-700 font-medium rounded-lg hover:bg-gray-300 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleChangePassword}
                  disabled={loading}
                  className="px-4 py-2 bg-purple-600 text-white font-medium rounded-lg hover:bg-purple-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {loading ? "Changing..." : "Change Password"}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
