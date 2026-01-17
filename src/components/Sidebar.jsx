import { useState } from "react";
import {
  Sidebar,
  SidebarItem,
  SidebarItemGroup,
  SidebarItems,
} from "flowbite-react";
import { Home, Calendar, Clock, User, Menu, X } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import depedLogo from "../assets/deped_logo.png";

export default function SidebarComponent({
  activePage,
  onPageChange,
  isCollapsed: externalIsCollapsed,
  onToggleCollapse,
}) {
  const [internalIsCollapsed, setInternalIsCollapsed] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // Use external state if provided, otherwise use internal state
  const isCollapsed =
    externalIsCollapsed !== undefined
      ? externalIsCollapsed
      : internalIsCollapsed;
  const setIsCollapsed = onToggleCollapse || setInternalIsCollapsed;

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
      label: "My Accounts",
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
      {/* Mobile Toggle Button */}
      <button
        onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
        className="fixed top-4 left-4 z-50 p-2 rounded-lg bg-white shadow-lg hover:bg-gray-100 lg:hidden transition-colors"
        aria-label="Toggle sidebar"
      >
        {isMobileMenuOpen ? (
          <X className="w-6 h-6 text-gray-700" />
        ) : (
          <Menu className="w-6 h-6 text-gray-700" />
        )}
      </button>

      {/* Desktop Toggle Button */}
      <button
        onClick={() => setIsCollapsed(!isCollapsed)}
        className="hidden lg:block fixed top-4 left-4 z-50 p-2 rounded-lg bg-white shadow-lg hover:bg-gray-100 transition-colors"
        style={{ left: isCollapsed ? "1rem" : "17rem" }}
        aria-label="Toggle sidebar"
      >
        {isCollapsed ? (
          <Menu className="w-5 h-5 text-gray-700" />
        ) : (
          <X className="w-5 h-5 text-gray-700" />
        )}
      </button>

      {/* Sidebar - Desktop */}
      <div
        className={`hidden lg:block fixed left-0 top-0 z-40 h-screen w-64 transition-all duration-300 ${
          isCollapsed ? "-translate-x-full" : "translate-x-0"
        }`}
      >
        <Sidebar
          aria-label="Sidebar navigation"
          className="h-full border-r border-gray-200 w-64"
        >
          <div className="p-4 border-b border-gray-200">
            <div className="flex items-center">
              <img
                src={depedLogo}
                alt="DepEd Logo"
                className="w-8 h-8 object-contain"
              />
              <span className="ml-2 text-lg font-semibold text-gray-800">
                OSDS
              </span>
            </div>
          </div>

          <SidebarItems>
            <SidebarItemGroup>
              {navigationItems.map((item) => {
                const Icon = item.icon;
                const isActive = activePage === item.page;

                return (
                  <SidebarItem
                    key={item.page}
                    onClick={() => onPageChange(item.page)}
                    className={`cursor-pointer transition-colors ${
                      isActive
                        ? "bg-purple-50 text-purple-700 border-l-4 border-purple-600"
                        : "text-gray-700 hover:bg-gray-50"
                    }`}
                    icon={Icon}
                  >
                    {item.label}
                  </SidebarItem>
                );
              })}
            </SidebarItemGroup>
          </SidebarItems>
        </Sidebar>
      </div>

      {/* Sidebar - Mobile */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <>
            <motion.div
              initial={{ x: -300, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: -300, opacity: 0 }}
              transition={{ duration: 0.3 }}
              className="fixed left-0 top-0 z-40 h-screen lg:hidden"
            >
              <Sidebar
                aria-label="Sidebar navigation"
                className="h-full border-r border-gray-200 w-64"
              >
                <div className="p-4 border-b border-gray-200">
                  <div className="flex items-center">
                    <img
                      src={depedLogo}
                      alt="DepEd Logo"
                      className="w-8 h-8 object-contain"
                    />
                    <span className="ml-2 text-lg font-semibold text-gray-800">
                      OSDS
                    </span>
                  </div>
                </div>

                <SidebarItems>
                  <SidebarItemGroup>
                    {navigationItems.map((item) => {
                      const Icon = item.icon;
                      const isActive = activePage === item.page;

                      return (
                        <SidebarItem
                          key={item.page}
                          onClick={() => {
                            onPageChange(item.page);
                            setIsMobileMenuOpen(false);
                          }}
                          className={`cursor-pointer transition-colors ${
                            isActive
                              ? "bg-purple-50 text-purple-700 border-l-4 border-purple-600"
                              : "text-gray-700 hover:bg-gray-50"
                          }`}
                          icon={Icon}
                        >
                          {item.label}
                        </SidebarItem>
                      );
                    })}
                  </SidebarItemGroup>
                </SidebarItems>
              </Sidebar>
            </motion.div>
            {/* Mobile Overlay */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/50 z-30 lg:hidden"
              onClick={() => setIsMobileMenuOpen(false)}
            />
          </>
        )}
      </AnimatePresence>
    </>
  );
}
