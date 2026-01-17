import { useState } from "react";
import SidebarComponent from "./Sidebar";
import { useAuth } from "../contexts/AuthContext";
import { LogOut, Bell, MessageSquare, CheckSquare } from "lucide-react";
import { Button } from "flowbite-react";

export default function DashboardLayout({
  children,
  activePage,
  onPageChange,
}) {
  const { profile, signOut } = useAuth();
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* Sidebar */}
      <SidebarComponent
        activePage={activePage}
        onPageChange={onPageChange}
        isCollapsed={isSidebarCollapsed}
        onToggleCollapse={setIsSidebarCollapsed}
      />

      {/* Main Content Area */}
      <div
        className={`flex-1 transition-all duration-300 ${
          isSidebarCollapsed ? "lg:ml-0" : "lg:ml-64"
        }`}
      >
        {/* Top Header */}
        <header className="bg-gradient-to-r from-purple-600 to-purple-700 border-b border-purple-500 sticky top-0 z-30 shadow-md">
          <div className="px-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between h-16">
              {/* Left side - Logo and Title */}
              <div className="flex items-center gap-4">
                <h1 className="text-xl font-semibold text-white">
                  Appointment System
                </h1>
              </div>

              {/* Right side - Icons and User Profile */}
              <div className="flex items-center gap-3">
                {/* Notification Icons */}
                <button
                  className="p-2 rounded-lg hover:bg-purple-500 transition-colors relative"
                  aria-label="Notifications"
                >
                  <Bell className="w-5 h-5 text-white" />
                  <span className="absolute top-1 right-1 w-2 h-2 bg-red-400 rounded-full"></span>
                </button>

                <button
                  className="p-2 rounded-lg hover:bg-purple-500 transition-colors"
                  aria-label="Messages"
                >
                  <MessageSquare className="w-5 h-5 text-white" />
                </button>

                <button
                  className="p-2 rounded-lg hover:bg-purple-500 transition-colors"
                  aria-label="Tasks"
                >
                  <CheckSquare className="w-5 h-5 text-white" />
                </button>

                {/* User Profile */}
                <div className="flex items-center gap-3 pl-3 border-l border-purple-400">
                  <div className="text-right hidden sm:block">
                    <p className="text-sm font-medium text-white">
                      {profile?.full_name || "User"}
                    </p>
                    <p className="text-xs text-purple-100">
                      {profile?.email || "user@example.com"}
                    </p>
                  </div>
                  <div className="w-10 h-10 rounded-full bg-white/20 backdrop-blur-sm border-2 border-white/30 flex items-center justify-center text-white font-semibold hover:bg-white/30 transition-colors">
                    {profile?.full_name?.charAt(0)?.toUpperCase() || "U"}
                  </div>
                  <Button
                    size="sm"
                    color="light"
                    onClick={signOut}
                    className="hidden sm:flex"
                  >
                    <LogOut className="w-4 h-4 mr-1" />
                    Sign Out
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
