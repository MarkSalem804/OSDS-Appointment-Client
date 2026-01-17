import { useState, useEffect, useCallback, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Label, Select } from "flowbite-react";
import {
  UserPlus,
  Edit,
  RefreshCw,
  Mail,
  User,
  Shield,
  X,
  Check,
} from "lucide-react";
import {
  getAllUsers,
  registerUser,
  updateUser,
  resetPassword,
} from "../../services/user-service";
import { getAllUnits } from "../../services/unit-service";
import { useToast } from "../../contexts/ToastContext";
import DataTable from "../../components/DataTable";

export default function UsersManagement() {
  const { showSuccess, showError } = useToast();
  const [users, setUsers] = useState([]);
  const [units, setUnits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showResetModal, setShowResetModal] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const [formData, setFormData] = useState({
    email: "",
    fullName: "",
    role: "user",
    unitId: "",
    positionTitle: "",
    contactNumber: "",
  });

  const fetchUsers = useCallback(async () => {
    try {
      setLoading(true);
      const result = await getAllUsers({ isActive: true });
      if (result.success) {
        setUsers(result.data || []);
      }
    } catch (error) {
      console.error("Error fetching users:", error);
      showError("Failed to load users");
    } finally {
      setLoading(false);
    }
  }, [showError]);

  const fetchUnits = useCallback(async () => {
    try {
      const result = await getAllUnits(true);
      if (result.success) {
        setUnits(result.data || []);
      }
    } catch (error) {
      console.error("Error fetching units:", error);
      showError("Failed to load units");
    }
  }, [showError]);

  useEffect(() => {
    fetchUsers();
    fetchUnits();
  }, [fetchUsers, fetchUnits]);

  const handleAddUser = async () => {
    try {
      const userData = {
        ...formData,
        unitId: formData.unitId ? parseInt(formData.unitId) : null,
      };
      const result = await registerUser(userData);
      if (result.success) {
        showSuccess("User created successfully");
        setShowAddModal(false);
        resetForm();
        fetchUsers();
      }
    } catch (error) {
      showError(error.message || "Failed to create user");
    }
  };

  const handleUpdateUser = async () => {
    try {
      const userData = {
        ...formData,
        unitId: formData.unitId ? parseInt(formData.unitId) : null,
      };
      const result = await updateUser(selectedUser.id, userData);
      if (result.success) {
        showSuccess("User updated successfully");
        setShowEditModal(false);
        resetForm();
        setSelectedUser(null);
        fetchUsers();
      }
    } catch (error) {
      showError(error.message || "Failed to update user");
    }
  };

  const handleResetPassword = async () => {
    try {
      const result = await resetPassword(selectedUser.id);
      if (result.success) {
        showSuccess("Password reset email sent successfully");
        setShowResetModal(false);
        setSelectedUser(null);
      }
    } catch (error) {
      showError(error.message || "Failed to reset password");
    }
  };

  const resetForm = () => {
    setFormData({
      email: "",
      fullName: "",
      role: "user",
      unitId: "",
      positionTitle: "",
      contactNumber: "",
    });
  };

  const openEditModal = (user) => {
    setSelectedUser(user);
    setFormData({
      email: user.email || "",
      fullName: user.fullName || user.full_name || "",
      role: user.role || "user",
      unitId: user.unitId || user.unit?.id || "",
      positionTitle: user.positionTitle || "",
      contactNumber: user.contactNumber || "",
    });
    setShowEditModal(true);
  };

  const openResetModal = (user) => {
    setSelectedUser(user);
    setShowResetModal(true);
  };

  // Render actions for each row
  const renderActions = useCallback(
    (user) => (
      <div className="flex items-center gap-1 sm:gap-2 justify-end">
        <button
          onClick={() => openEditModal(user)}
          className="flex items-center gap-1 px-2 sm:px-3 py-1.5 text-xs font-medium text-purple-700 bg-purple-50 rounded-lg hover:bg-purple-100 transition-colors whitespace-nowrap flex-shrink-0"
          title="Edit"
        >
          <Edit className="w-3 h-3 sm:w-4 sm:h-4" />
          <span className="hidden sm:inline">Edit</span>
        </button>
        <button
          onClick={() => openResetModal(user)}
          className="flex items-center gap-1 px-2 sm:px-3 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 rounded-lg hover:bg-blue-100 transition-colors whitespace-nowrap flex-shrink-0"
          title="Reset Password"
        >
          <RefreshCw className="w-3 h-3 sm:w-4 sm:h-4" />
          <span className="hidden sm:inline">Reset</span>
        </button>
      </div>
    ),
    []
  );

  // Define table columns
  const columns = useMemo(
    () => [
      {
        id: "actions",
        label: "Actions",
        accessor: () => "",
        render: (row) => renderActions(row),
        sortable: false,
      },
      {
        id: "name",
        label: "Name",
        accessor: (row) => row.fullName || row.full_name || row.email || "N/A",
        render: (row) => (
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-purple-600 flex items-center justify-center text-white font-semibold text-xs flex-shrink-0">
              {(row.fullName || row.full_name || row.email || "U")
                .charAt(0)
                .toUpperCase()}
            </div>
            <div className="flex flex-col min-w-0">
              <span className="text-sm font-medium text-gray-900 truncate">
                {row.fullName || row.full_name || row.email || "N/A"}
              </span>
              {(row.fullName || row.full_name) && (
                <span className="text-xs text-gray-500 truncate">
                  {row.email}
                </span>
              )}
            </div>
          </div>
        ),
      },
      {
        id: "email",
        label: "Email",
        accessor: (row) => row.email || "N/A",
        render: (row) => (
          <span className="text-sm text-gray-700">{row.email || "N/A"}</span>
        ),
      },
      {
        id: "role",
        label: "Role",
        accessor: (row) => row.role || "user",
        render: (row) => (
          <div className="flex items-center gap-2">
            {row.role === "admin" && (
              <Shield className="w-4 h-4 text-purple-600 flex-shrink-0" />
            )}
            <span
              className={`px-2 py-1 rounded-full text-xs font-medium ${
                row.role === "admin"
                  ? "bg-purple-100 text-purple-700"
                  : "bg-gray-100 text-gray-700"
              }`}
            >
              {row.role || "user"}
            </span>
          </div>
        ),
      },
      {
        id: "status",
        label: "Status",
        accessor: (row) => {
          if (row.isTemporary === true) {
            if (row.temporaryAccountExpiresAt) {
              const expiresAt = new Date(row.temporaryAccountExpiresAt);
              const now = new Date();
              return expiresAt < now ? "expired" : "temporary";
            }
            return "temporary";
          }
          return "permanent";
        },
        render: (row) => {
          const isTemporary = row.isTemporary === true;
          let statusText = "Permanent";
          let statusClass = "bg-blue-100 text-blue-800";

          if (isTemporary) {
            if (row.temporaryAccountExpiresAt) {
              const expiresAt = new Date(row.temporaryAccountExpiresAt);
              const now = new Date();
              if (expiresAt < now) {
                statusText = "Expired";
                statusClass = "bg-red-100 text-red-800";
              } else {
                statusText = "Temporary";
                statusClass = "bg-yellow-100 text-yellow-800";
              }
            } else {
              statusText = "Temporary";
              statusClass = "bg-yellow-100 text-yellow-800";
            }
          }

          return (
            <span
              className={`px-2 py-1 rounded-full text-xs font-medium ${statusClass}`}
            >
              {statusText}
            </span>
          );
        },
      },
      {
        id: "unit",
        label: "Unit",
        accessor: (row) => row.unit?.name || "N/A",
        render: (row) => (
          <span className="text-sm text-gray-700">
            {row.unit?.name || "N/A"}
          </span>
        ),
      },
      {
        id: "position",
        label: "Position",
        accessor: (row) => row.positionTitle || "N/A",
        render: (row) => (
          <span className="text-sm text-gray-700">
            {row.positionTitle || "N/A"}
          </span>
        ),
      },
      {
        id: "contact",
        label: "Contact",
        accessor: (row) => row.contactNumber || "N/A",
        render: (row) => (
          <span className="text-sm text-gray-700">
            {row.contactNumber || "N/A"}
          </span>
        ),
      },
    ],
    [renderActions]
  );

  return (
    <div className="bg-white rounded-lg shadow p-3 sm:p-4 md:p-6 w-full max-w-full overflow-hidden">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-3 sm:mb-4 md:mb-6 gap-2 sm:gap-3 md:gap-4">
        <h2 className="text-base sm:text-lg md:text-xl lg:text-2xl font-bold text-gray-800 truncate">
          Users Management
        </h2>
        <div className="flex items-center gap-2 flex-shrink-0">
          <button
            onClick={() => {
              resetForm();
              setShowAddModal(true);
            }}
            className="flex items-center gap-1.5 sm:gap-2 px-2 sm:px-2.5 md:px-3 lg:px-4 py-1.5 sm:py-2 text-xs sm:text-sm font-medium text-white bg-purple-600 hover:bg-purple-700 rounded-lg transition-colors whitespace-nowrap"
          >
            <UserPlus className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            <span className="hidden sm:inline">Add User</span>
          </button>
          <button
            onClick={() => fetchUsers()}
            className="flex items-center gap-1.5 sm:gap-2 px-2 sm:px-2.5 md:px-3 lg:px-4 py-1.5 sm:py-2 text-xs sm:text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors whitespace-nowrap"
          >
            <RefreshCw className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            <span className="hidden sm:inline">Refresh</span>
          </button>
        </div>
      </div>

      {/* DataTable */}
      <DataTable
        data={users}
        columns={columns}
        loading={loading}
        searchPlaceholder="Search by name, email, position, or unit..."
        pagination={true}
        rowsPerPageOptions={[5, 10, 25, 50]}
        sortable={true}
        emptyMessage="No users found"
      />

      {/* Add User Modal */}
      <AnimatePresence>
        {showAddModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/50 backdrop-blur-sm"
              onClick={() => setShowAddModal(false)}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative z-50 bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto"
            >
              <div className="px-6 py-4 border-b border-gray-200">
                <h3 className="text-xl font-semibold text-gray-900">
                  Add New User
                </h3>
              </div>
              <div className="px-6 py-4">
                <div className="space-y-4">
                  <div>
                    <Label
                      htmlFor="add-email"
                      className="block text-sm font-medium text-gray-700 mb-1.5"
                    >
                      Email
                    </Label>
                    <input
                      id="add-email"
                      type="email"
                      value={formData.email}
                      onChange={(e) =>
                        setFormData({ ...formData, email: e.target.value })
                      }
                      required
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent text-gray-700"
                    />
                  </div>
                  <div>
                    <Label
                      htmlFor="add-fullName"
                      className="block text-sm font-medium text-gray-700 mb-1.5"
                    >
                      Full Name
                    </Label>
                    <input
                      id="add-fullName"
                      type="text"
                      value={formData.fullName}
                      onChange={(e) =>
                        setFormData({ ...formData, fullName: e.target.value })
                      }
                      required
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent text-gray-700"
                    />
                  </div>
                  <div>
                    <Label
                      htmlFor="add-role"
                      className="block text-sm font-medium text-gray-700 mb-1.5"
                    >
                      Role
                    </Label>
                    <Select
                      id="add-role"
                      value={formData.role}
                      onChange={(e) =>
                        setFormData({ ...formData, role: e.target.value })
                      }
                    >
                      <option value="user">User</option>
                      <option value="admin">Admin</option>
                    </Select>
                  </div>
                  <div>
                    <Label
                      htmlFor="add-unit"
                      className="block text-sm font-medium text-gray-700 mb-1.5"
                    >
                      Unit
                    </Label>
                    <Select
                      id="add-unit"
                      value={formData.unitId}
                      onChange={(e) =>
                        setFormData({ ...formData, unitId: e.target.value })
                      }
                    >
                      <option value="">Select a unit</option>
                      {units.map((unit) => (
                        <option key={unit.id} value={unit.id}>
                          {unit.name}
                        </option>
                      ))}
                    </Select>
                  </div>
                  <div>
                    <Label
                      htmlFor="add-positionTitle"
                      className="block text-sm font-medium text-gray-700 mb-1.5"
                    >
                      Position Title
                    </Label>
                    <input
                      id="add-positionTitle"
                      type="text"
                      value={formData.positionTitle}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          positionTitle: e.target.value,
                        })
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent text-gray-700"
                    />
                  </div>
                  <div>
                    <Label
                      htmlFor="add-contactNumber"
                      className="block text-sm font-medium text-gray-700 mb-1.5"
                    >
                      Contact Number
                    </Label>
                    <input
                      id="add-contactNumber"
                      type="text"
                      value={formData.contactNumber}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          contactNumber: e.target.value,
                        })
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent text-gray-700"
                    />
                  </div>
                </div>
              </div>
              <div className="px-6 py-4 border-t border-gray-200 flex justify-end gap-3">
                <button
                  onClick={handleAddUser}
                  className="bg-purple-600 hover:bg-purple-700 text-white font-medium px-4 py-2.5 rounded-lg flex items-center gap-2 transition-colors duration-200 shadow-sm hover:shadow-md"
                >
                  <Check className="w-4 h-4" />
                  <span>Create User</span>
                </button>
                <button
                  onClick={() => {
                    setShowAddModal(false);
                    resetForm();
                  }}
                  className="bg-gray-600 hover:bg-gray-700 text-white font-medium px-4 py-2.5 rounded-lg flex items-center gap-2 transition-colors duration-200 shadow-sm hover:shadow-md"
                >
                  <X className="w-4 h-4" />
                  <span>Cancel</span>
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Edit User Modal */}
      <AnimatePresence>
        {showEditModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/50 backdrop-blur-sm"
              onClick={() => setShowEditModal(false)}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative z-50 bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto"
            >
              <div className="px-6 py-4 border-b border-gray-200">
                <h3 className="text-xl font-semibold text-gray-900">
                  Edit User
                </h3>
              </div>
              <div className="px-6 py-4">
                <div className="space-y-4">
                  <div>
                    <Label
                      htmlFor="edit-email"
                      className="block text-sm font-medium text-gray-700 mb-1.5"
                    >
                      Email
                    </Label>
                    <input
                      id="edit-email"
                      type="email"
                      value={formData.email}
                      onChange={(e) =>
                        setFormData({ ...formData, email: e.target.value })
                      }
                      required
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent text-gray-700"
                    />
                  </div>
                  <div>
                    <Label
                      htmlFor="edit-fullName"
                      className="block text-sm font-medium text-gray-700 mb-1.5"
                    >
                      Full Name
                    </Label>
                    <input
                      id="edit-fullName"
                      type="text"
                      value={formData.fullName}
                      onChange={(e) =>
                        setFormData({ ...formData, fullName: e.target.value })
                      }
                      required
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent text-gray-700"
                    />
                  </div>
                  <div>
                    <Label
                      htmlFor="edit-role"
                      className="block text-sm font-medium text-gray-700 mb-1.5"
                    >
                      Role
                    </Label>
                    <Select
                      id="edit-role"
                      value={formData.role}
                      onChange={(e) =>
                        setFormData({ ...formData, role: e.target.value })
                      }
                    >
                      <option value="user">User</option>
                      <option value="admin">Admin</option>
                    </Select>
                  </div>
                  <div>
                    <Label
                      htmlFor="edit-unit"
                      className="block text-sm font-medium text-gray-700 mb-1.5"
                    >
                      Unit
                    </Label>
                    <Select
                      id="edit-unit"
                      value={formData.unitId}
                      onChange={(e) =>
                        setFormData({ ...formData, unitId: e.target.value })
                      }
                    >
                      <option value="">Select a unit</option>
                      {units.map((unit) => (
                        <option key={unit.id} value={unit.id}>
                          {unit.name}
                        </option>
                      ))}
                    </Select>
                  </div>
                  <div>
                    <Label
                      htmlFor="edit-positionTitle"
                      className="block text-sm font-medium text-gray-700 mb-1.5"
                    >
                      Position Title
                    </Label>
                    <input
                      id="edit-positionTitle"
                      type="text"
                      value={formData.positionTitle}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          positionTitle: e.target.value,
                        })
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent text-gray-700"
                    />
                  </div>
                  <div>
                    <Label
                      htmlFor="edit-contactNumber"
                      className="block text-sm font-medium text-gray-700 mb-1.5"
                    >
                      Contact Number
                    </Label>
                    <input
                      id="edit-contactNumber"
                      type="text"
                      value={formData.contactNumber}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          contactNumber: e.target.value,
                        })
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent text-gray-700"
                    />
                  </div>
                </div>
              </div>
              <div className="px-6 py-4 border-t border-gray-200 flex justify-end gap-3">
                <button
                  onClick={handleUpdateUser}
                  className="bg-purple-600 hover:bg-purple-700 text-white font-medium px-4 py-2.5 rounded-lg flex items-center gap-2 transition-colors duration-200 shadow-sm hover:shadow-md"
                >
                  <Check className="w-4 h-4" />
                  <span>Update User</span>
                </button>
                <button
                  onClick={() => {
                    setShowEditModal(false);
                    resetForm();
                    setSelectedUser(null);
                  }}
                  className="bg-gray-600 hover:bg-gray-700 text-white font-medium px-4 py-2.5 rounded-lg flex items-center gap-2 transition-colors duration-200 shadow-sm hover:shadow-md"
                >
                  <X className="w-4 h-4" />
                  <span>Cancel</span>
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Reset Password Modal */}
      <AnimatePresence>
        {showResetModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/50 backdrop-blur-sm"
              onClick={() => setShowResetModal(false)}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative z-50 bg-white rounded-lg shadow-xl max-w-md w-full"
            >
              <div className="px-6 py-4 border-b border-gray-200">
                <h3 className="text-xl font-semibold text-gray-900">
                  Reset Password
                </h3>
              </div>
              <div className="px-6 py-4">
                <div className="space-y-4">
                  <p className="text-gray-600">
                    Are you sure you want to reset the password for{" "}
                    <span className="font-semibold">
                      {selectedUser?.fullName ||
                        selectedUser?.full_name ||
                        selectedUser?.email}
                    </span>
                    ? A password reset email will be sent to their email
                    address.
                  </p>
                </div>
              </div>
              <div className="px-6 py-4 border-t border-gray-200 flex justify-end gap-3">
                <button
                  onClick={handleResetPassword}
                  className="bg-purple-600 hover:bg-purple-700 text-white font-medium px-4 py-2.5 rounded-lg flex items-center gap-2 transition-colors duration-200 shadow-sm hover:shadow-md"
                >
                  <Check className="w-4 h-4" />
                  <span>Reset Password</span>
                </button>
                <button
                  onClick={() => {
                    setShowResetModal(false);
                    setSelectedUser(null);
                  }}
                  className="bg-gray-600 hover:bg-gray-700 text-white font-medium px-4 py-2.5 rounded-lg flex items-center gap-2 transition-colors duration-200 shadow-sm hover:shadow-md"
                >
                  <X className="w-4 h-4" />
                  <span>Cancel</span>
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
