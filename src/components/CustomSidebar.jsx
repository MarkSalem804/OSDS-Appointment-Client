import { Home, Calendar, Clock, User } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import depedLogo from "../assets/deped_logo.png";
import { useAuth } from "../contexts/AuthContext";

export default function CustomSidebar({
  activePage,
  onPageChange,
  isCollapsed,
  isMobileMenuOpen,
  onCloseMobile,
  pendingAppointmentsCount = 0,
}) {
  const { profile } = useAuth();
  const isAdmin = profile?.role === "admin";

  const navigationItems = [
    {
      label: "Dashboard",
      icon: Home,
      page: "dashboard",
    },
    {
      label: "Appointments",
      icon: Calendar,
      page: "appointments",
    },
    {
      label: "Schedules",
      icon: Clock,
      page: "schedules",
    },
    {
      label: isAdmin ? "Users Management" : "My Accounts",
      icon: User,
      page: "my-accounts",
    },
    {
      label: "Calendar",
      icon: Calendar,
      page: "calendar",
    },
  ];

  return (
    <>
      {/* Desktop Sidebar */}
      <motion.div
        initial={false}
        animate={{
          x: isCollapsed ? -256 : 0,
        }}
        transition={{ duration: 0.3, ease: "easeInOut" }}
        className="hidden lg:block fixed left-0 top-0 z-40 h-screen w-64"
      >
        <div className="h-full border-r border-purple-200 flex flex-col bg-gradient-to-b from-purple-50 to-white shadow-sm">
          {/* Sidebar Header - Matches Main Header */}
          <div className="h-16 border-b border-purple-500 flex-shrink-0 flex items-center px-4 sm:px-6 lg:px-8 bg-gradient-to-r from-purple-600 to-purple-700">
            <div className="flex items-center">
              <img
                src={depedLogo}
                alt="DepEd Logo"
                className="w-8 h-8 object-contain"
              />
              <span className="ml-2 text-lg font-semibold text-white">
                OSDS
              </span>
            </div>
          </div>

          {/* Navigation Items */}
          <nav className="flex-1 overflow-y-auto py-2">
            <ul className="space-y-1 px-2">
              {navigationItems.map((item) => {
                const Icon = item.icon;
                const isActive = activePage === item.page;

                return (
                  <li key={item.page}>
                    <button
                      onClick={() => onPageChange(item.page)}
                      className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-all duration-200 relative ${
                        isActive
                          ? "bg-purple-100 text-purple-700 border-l-4 border-purple-600 font-medium shadow-sm"
                          : "text-gray-700 hover:bg-purple-50 hover:text-purple-600"
                      }`}
                    >
                      <Icon className="w-5 h-5 flex-shrink-0" />
                      <span className="text-sm">{item.label}</span>
                      {item.page === "appointments" &&
                        pendingAppointmentsCount > 0 && (
                          <span className="ml-auto bg-red-500 text-white text-xs font-bold rounded-full min-w-[20px] h-5 flex items-center justify-center px-1.5">
                            {pendingAppointmentsCount > 99
                              ? "99+"
                              : pendingAppointmentsCount}
                          </span>
                        )}
                    </button>
                  </li>
                );
              })}
            </ul>
          </nav>
        </div>
      </motion.div>

      {/* Mobile Sidebar */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <>
            <motion.div
              initial={{ x: -256, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: -256, opacity: 0 }}
              transition={{ duration: 0.3, ease: "easeInOut" }}
              className="fixed left-0 top-0 z-40 h-screen w-64 lg:hidden"
            >
              <div className="h-full border-r border-purple-200 flex flex-col bg-gradient-to-b from-purple-50 to-white shadow-sm">
                {/* Sidebar Header - Matches Main Header */}
                <div className="h-16 border-b border-purple-500 flex-shrink-0 flex items-center px-4 sm:px-6 lg:px-8 bg-gradient-to-r from-purple-600 to-purple-700">
                  <div className="flex items-center">
                    <img
                      src={depedLogo}
                      alt="DepEd Logo"
                      className="w-8 h-8 object-contain"
                    />
                    <span className="ml-2 text-lg font-semibold text-white">
                      OSDS
                    </span>
                  </div>
                </div>

                {/* Navigation Items */}
                <nav className="flex-1 overflow-y-auto py-2">
                  <ul className="space-y-1 px-2">
                    {navigationItems.map((item) => {
                      const Icon = item.icon;
                      const isActive = activePage === item.page;

                      return (
                        <li key={item.page}>
                          <button
                            onClick={() => {
                              onPageChange(item.page);
                              onCloseMobile();
                            }}
                            className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-all duration-200 relative ${
                              isActive
                                ? "bg-purple-100 text-purple-700 border-l-4 border-purple-600 font-medium shadow-sm"
                                : "text-gray-700 hover:bg-purple-50 hover:text-purple-600"
                            }`}
                          >
                            <Icon className="w-5 h-5 flex-shrink-0" />
                            <span className="text-sm">{item.label}</span>
                            {item.page === "appointments" &&
                              pendingAppointmentsCount > 0 && (
                                <span className="ml-auto bg-red-500 text-white text-xs font-bold rounded-full min-w-[20px] h-5 flex items-center justify-center px-1.5">
                                  {pendingAppointmentsCount > 99
                                    ? "99+"
                                    : pendingAppointmentsCount}
                                </span>
                              )}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </nav>
              </div>
            </motion.div>

            {/* Mobile Overlay */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/50 z-30 lg:hidden"
              onClick={onCloseMobile}
            />
          </>
        )}
      </AnimatePresence>
    </>
  );
}
