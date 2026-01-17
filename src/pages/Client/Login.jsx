import { useState } from "react";
import { motion } from "framer-motion";
import { useAuth } from "../../contexts/AuthContext";
import { useToast } from "../../contexts/ToastContext";
import { Eye, EyeOff, User, Mail, Menu } from "lucide-react";
import DialogModal from "../../components/DialogModal";
import AppointmentForm from "./AppointmentForm";
import depedLogo from "../../assets/deped_logo.png";
import depedFullLogo from "../../assets/Logo-DepEd-1.png";
import dangalImusLogo from "../../assets/Dangal ng imus Colored.png";
import bagongPilipinasLogo from "../../assets/Bagong-Pilipinas-Logo.png";

export default function Login() {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [subscriptionEmail, setSubscriptionEmail] = useState("");
  const [loginError, setLoginError] = useState("");
  const [subscriptionError, setSubscriptionError] = useState("");
  const [loginLoading, setLoginLoading] = useState(false);
  const [subscriptionLoading, setSubscriptionLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showInfoModal, setShowInfoModal] = useState(false);
  const [showNavMenu, setShowNavMenu] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");
  const [showAppointmentForm, setShowAppointmentForm] = useState(false);
  const { signIn, signUp, requestTempAccount } = useAuth();
  const { showSuccess, showError, showWarning } = useToast();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoginError("");
    setLoginLoading(true);

    if (isLogin) {
      const { error } = await signIn(email, password);
      if (error) {
        setLoginError(error.message);
        // Show appropriate error toast based on error type
        if (error.message.toLowerCase().includes("password")) {
          showError("Invalid password. Please try again.");
        } else if (error.message.toLowerCase().includes("not found")) {
          showError("User not found. Please check your email.");
        } else if (error.message.toLowerCase().includes("expired")) {
          showWarning(
            "Your temporary account has expired. Please request a new one."
          );
        } else {
          showError(error.message);
        }
      } else {
        // Successful login
        showSuccess("Login successful! Welcome back.");
      }
    } else {
      if (!fullName.trim()) {
        setLoginError("Full name is required");
        showWarning("Full name is required");
        setLoginLoading(false);
        return;
      }
      const { error } = await signUp(email, password, fullName);
      if (error) {
        setLoginError(error.message);
        showError(error.message);
      } else {
        showSuccess("Account created successfully!");
      }
    }

    setLoginLoading(false);
  };

  const handleSubscription = async (e) => {
    e.preventDefault();
    setSubscriptionError("");
    setSubscriptionLoading(true);

    if (!subscriptionEmail.trim()) {
      setSubscriptionError("Email is required");
      showWarning("Please enter your email address");
      setSubscriptionLoading(false);
      return;
    }

    const { error, message } = await requestTempAccount(subscriptionEmail);
    if (error) {
      setSubscriptionError(error.message);
      if (error.message.toLowerCase().includes("invalid")) {
        showError("Invalid email format. Please check and try again.");
      } else if (error.message.toLowerCase().includes("already exists")) {
        showWarning(
          "An account with this email already exists. Check your email for credentials."
        );
      } else {
        showError(error.message);
      }
    } else {
      // Success - show success message and clear email
      setSubscriptionError("");
      setSubscriptionEmail("");
      setSuccessMessage(
        message || "Temporary account credentials have been sent to your email!"
      );
      setShowSuccessModal(true);
      setShowInfoModal(false); // Close subscription modal on success
      showSuccess("Temporary account credentials sent to your email!");
    }

    setSubscriptionLoading(false);
  };

  // Show appointment form if requested
  if (showAppointmentForm) {
    return <AppointmentForm onBack={() => setShowAppointmentForm(false)} />;
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100 p-4 relative">
      {/* Desktop navigation (upper right of page) */}
      <nav className="fixed top-6 right-8 md:right-12 lg:right-16 z-30 hidden md:flex items-center gap-6 text-sm font-medium text-purple-700">
        <button
          type="button"
          className="hover:text-purple-900 transition-colors"
        >
          Citizen&apos;s charter
        </button>
        <button
          type="button"
          className="hover:text-purple-900 transition-colors"
        >
          Data privacy and policy
        </button>
        <button
          type="button"
          className="hover:text-purple-900 transition-colors"
        >
          Guides
        </button>
      </nav>

      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.3 }}
        className="w-full max-w-7xl rounded-3xl overflow-visible"
      >
        <div className="flex flex-col md:flex-row gap-6 md:gap-0">
          {/* Left Panel - Subscription (hidden on mobile, available via modal) */}
          <div className="relative hidden md:flex w-full md:w-1/2 bg-gradient-to-br from-purple-600 to-blue-700 p-10 md:p-16 lg:p-20 flex-col justify-between md:min-h-[600px] order-2 md:order-1 rounded-3xl md:rounded-none md:rounded-l-3xl">
            {/* Background Pattern */}
            <div className="absolute inset-0 opacity-10">
              <div
                className="absolute inset-0"
                style={{
                  backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='1'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
                }}
              ></div>
            </div>

            {/* Main Content */}
            <div className="relative z-10 flex-1 flex flex-col justify-center">
              <motion.h2
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.2 }}
                className="text-2xl md:text-3xl font-bold text-white mb-12"
              >
                Want to track your appointments?
              </motion.h2>
              <motion.h3
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.3 }}
                className="text-white/80 text-base md:text-lg leading-relaxed -mt-8 mb-10"
              >
                Kindly submit your email to us, so we can send your temporary
                account credentials.
              </motion.h3>

              <form onSubmit={handleSubscription} className="space-y-8">
                <motion.div
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.5, delay: 0.4 }}
                >
                  <motion.label
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ duration: 0.4, delay: 0.5 }}
                    className="block text-white text-sm mb-3"
                  >
                    Enter Your Email
                  </motion.label>
                  <div className="flex items-center border-b-2 border-white/50 pb-3">
                    <Mail className="w-5 h-5 text-white mr-4" />
                    <input
                      type="email"
                      value={subscriptionEmail}
                      onChange={(e) => setSubscriptionEmail(e.target.value)}
                      placeholder="makefutureit@gmail.com"
                      className="bg-transparent text-white placeholder-white/70 flex-1 outline-none text-base"
                    />
                  </div>
                </motion.div>

                {subscriptionError && (
                  <motion.div
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="text-red-200 text-sm bg-red-500/20 border border-red-400/50 rounded-lg p-3"
                  >
                    {subscriptionError}
                  </motion.div>
                )}

                <motion.button
                  type="submit"
                  disabled={subscriptionLoading}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: 0.6 }}
                  whileHover={{ scale: subscriptionLoading ? 1 : 1.05 }}
                  whileTap={{ scale: subscriptionLoading ? 1 : 0.95 }}
                  className="w-full bg-white text-purple-600 font-semibold py-4 text-base rounded-lg hover:bg-gray-100 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {subscriptionLoading ? "Sending..." : "Submit"}
                </motion.button>
              </form>
            </div>
          </div>

          {/* Right Panel - Login (shown above on mobile) */}
          <div className="relative w-full md:w-1/2 bg-transparent md:bg-white p-4 md:p-12 lg:p-14 flex flex-col min-h-[480px] md:min-h-[560px] order-1 md:order-2 rounded-none md:rounded-none md:rounded-r-3xl shadow-none md:shadow-none">
            {/* Login Form */}
            <div className="flex-1 flex flex-col justify-center">
              <motion.div
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.2 }}
                className="flex items-center gap-4 mb-8"
              >
                <img
                  src={depedLogo}
                  alt="DepEd Logo"
                  className="w-16 h-16 md:w-20 md:h-20 object-contain"
                />
                <h2 className="text-lg md:text-xl font-semibold text-purple-600 leading-tight">
                  <span className="block">Office of the Schools</span>
                  <span className="block">Division Superintendent</span>
                </h2>
              </motion.div>

              <form onSubmit={handleSubmit} className="space-y-6">
                {!isLogin && (
                  <motion.div
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.5, delay: 0.3 }}
                  >
                    <div className="flex items-center border-b border-gray-300 pb-2 mb-2">
                      <User className="w-4 h-4 text-gray-400 mr-3" />
                      <label className="text-gray-400 text-xs">Full Name</label>
                    </div>
                    <input
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      required={!isLogin}
                      className="w-full border-b border-gray-300 pb-2 outline-none focus:border-purple-600 transition-colors text-sm"
                    />
                  </motion.div>
                )}

                <motion.div
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.5, delay: isLogin ? 0.3 : 0.4 }}
                >
                  <label htmlFor="email" className="label mb-1">
                    <span className="label-text text-purple-700 text-sm font-medium">
                      Username
                    </span>
                  </label>
                  <div
                    className={`flex items-center gap-2 w-full border-2 rounded-[5px] bg-white px-3 py-2 transition-colors ${
                      loginError
                        ? "border-red-500 focus-within:border-red-500"
                        : "border-gray-300 focus-within:border-purple-600"
                    }`}
                  >
                    <User className="w-4 h-4 opacity-50" />
                    <input
                      id="email"
                      type="text"
                      placeholder="Your username"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                      className="grow focus:outline-none bg-transparent"
                    />
                  </div>
                </motion.div>

                <motion.div
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.5, delay: isLogin ? 0.4 : 0.5 }}
                >
                  <label htmlFor="password" className="label mb-1">
                    <span className="label-text text-purple-700 text-sm font-medium">
                      Password
                    </span>
                  </label>
                  <div
                    className={`flex items-center gap-2 w-full border-2 rounded-[5px] bg-white px-3 py-2 transition-colors ${
                      loginError
                        ? "border-red-500 focus-within:border-red-500"
                        : "border-gray-300 focus-within:border-purple-600"
                    }`}
                  >
                    <Mail className="w-4 h-4 opacity-50" />
                    <input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      placeholder="Your password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      className="grow focus:outline-none bg-transparent"
                    />
                    <motion.button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      whileHover={{ scale: 1.1 }}
                      whileTap={{ scale: 0.9 }}
                      className="text-purple-400 hover:text-purple-600 transition-colors focus:outline-none p-0.5"
                      aria-label={
                        showPassword ? "Hide password" : "Show password"
                      }
                    >
                      {showPassword ? (
                        <EyeOff className="w-5 h-5" />
                      ) : (
                        <Eye className="w-5 h-5" />
                      )}
                    </motion.button>
                  </div>
                </motion.div>

                {loginError && (
                  <motion.div
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3 }}
                    className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs"
                  >
                    {loginError}
                  </motion.div>
                )}

                <motion.button
                  type="submit"
                  disabled={loginLoading}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: isLogin ? 0.5 : 0.6 }}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  className="w-full bg-purple-600 text-white font-semibold py-3 text-sm rounded-lg hover:bg-purple-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {loginLoading ? "Loading..." : "Sign in"}
                </motion.button>
              </form>

              {/* Divider */}
              <motion.div
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.4, delay: 0.65 }}
                className="divider my-6 text-gray-400 text-xs"
              >
                or
              </motion.div>

              {/* Schedule Appointment Button */}
              <motion.button
                type="button"
                onClick={() => setShowAppointmentForm(true)}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.7 }}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className="w-full bg-purple-600 text-white font-semibold py-3 text-sm rounded-lg hover:bg-purple-700 transition-colors"
              >
                Schedule Appointment Now
              </motion.button>

              {/* Footer logos and text (below Schedule Appointment button) */}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.5, delay: 0.8 }}
                className="mt-8 w-full flex flex-col items-center gap-3 text-center"
              >
                <div className="flex items-center justify-center gap-4 md:gap-6 flex-wrap">
                  <img
                    src={depedFullLogo}
                    alt="DepEd Logo"
                    className="h-8 md:h-10 object-contain"
                  />
                  <img
                    src={dangalImusLogo}
                    alt="Dangal ng Imus Logo"
                    className="h-8 md:h-10 object-contain"
                  />
                  <img
                    src={bagongPilipinasLogo}
                    alt="Bagong Pilipinas Logo"
                    className="h-8 md:h-10 object-contain"
                  />
                </div>
                <p className="text-[10px] md:text-xs text-gray-500">
                  SDOIC - All rights reserved 2025
                </p>
              </motion.div>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Global mobile hamburger menu (top-left of page) */}
      <button
        type="button"
        onClick={() => setShowNavMenu(true)}
        className="fixed top-4 left-4 z-40 w-9 h-9 rounded-md bg-white text-purple-600 flex items-center justify-center shadow hover:bg-purple-50 active:scale-95 transition-transform transition-colors md:hidden"
        aria-label="Open navigation menu"
      >
        <Menu className="w-5 h-5" />
      </button>

      {/* Global mobile CTA button (top-right of page) */}
      <button
        type="button"
        onClick={() => setShowInfoModal(true)}
        className="fixed top-4 right-4 z-40 px-4 py-2 rounded-lg bg-purple-600 text-white text-xs font-semibold shadow hover:bg-purple-700 active:scale-95 transition-transform transition-colors md:hidden"
        aria-label="Create temporary account"
      >
        Create temporary account
      </button>

      {/* Mobile modal for subscription / tracking info */}
      {showInfoModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center px-4 md:hidden">
          <div
            className="absolute inset-0 bg-black/40"
            onClick={() => setShowInfoModal(false)}
          />
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            transition={{ duration: 0.25 }}
            className="relative z-10 w-full max-w-md rounded-lg overflow-hidden shadow-2xl"
          >
            <div className="bg-gradient-to-br from-purple-600 to-blue-700 p-6 sm:p-8">
              <button
                type="button"
                onClick={() => setShowInfoModal(false)}
                className="absolute top-3 right-3 w-8 h-8 rounded-full bg-white/20 text-white flex items-center justify-center hover:bg-white/30 transition-colors"
                aria-label="Close information"
              >
                ✕
              </button>

              <h2 className="text-xl sm:text-2xl font-bold text-white mb-4">
                Want to track your appointments?
              </h2>
              <p className="text-white/80 text-sm sm:text-base leading-relaxed mb-6">
                Kindly submit your email to us, so we can send your temporary
                account credentials.
              </p>

              <form onSubmit={handleSubscription} className="space-y-6">
                <div>
                  <label className="block text-white text-xs sm:text-sm mb-2">
                    Enter Your Email
                  </label>
                  <div className="flex items-center border-b-2 border-white/50 pb-2">
                    <Mail className="w-4 h-4 sm:w-5 sm:h-5 text-white mr-3" />
                    <input
                      type="email"
                      value={subscriptionEmail}
                      onChange={(e) => setSubscriptionEmail(e.target.value)}
                      placeholder="makefutureit@gmail.com"
                      className="bg-transparent text-white placeholder-white/70 flex-1 outline-none text-sm sm:text-base"
                    />
                  </div>
                </div>

                {subscriptionError && (
                  <div className="text-red-200 text-xs sm:text-sm bg-red-500/20 border border-red-400/50 rounded-lg p-3">
                    {subscriptionError}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={subscriptionLoading}
                  className="w-full bg-white text-purple-600 font-semibold py-3 text-sm sm:text-base rounded-full hover:bg-gray-100 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {subscriptionLoading ? "Sending..." : "GO!"}
                </button>
              </form>
            </div>
          </motion.div>
        </div>
      )}

      {/* Mobile navigation menu modal */}
      {showNavMenu && (
        <div className="fixed inset-0 z-50 flex items-start justify-start px-4 pt-16 md:hidden">
          <div
            className="absolute inset-0 bg-black/40"
            onClick={() => setShowNavMenu(false)}
          />
          <motion.nav
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.2 }}
            className="relative z-10 w-64 max-w-[80vw] bg-white rounded-lg shadow-xl p-4 space-y-3"
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold uppercase text-gray-500">
                Navigation
              </span>
              <button
                type="button"
                onClick={() => setShowNavMenu(false)}
                className="text-gray-400 hover:text-gray-600 text-sm"
              >
                ✕
              </button>
            </div>
            <button
              type="button"
              className="w-full text-left px-3 py-2 rounded-md text-sm font-medium text-purple-700 hover:bg-purple-50"
            >
              Citizen&apos;s charter
            </button>
            <button
              type="button"
              className="w-full text-left px-3 py-2 rounded-md text-sm font-medium text-purple-700 hover:bg-purple-50"
            >
              Data privacy and policy
            </button>
            <button
              type="button"
              className="w-full text-left px-3 py-2 rounded-md text-sm font-medium text-purple-700 hover:bg-purple-50"
            >
              Guides
            </button>
          </motion.nav>
        </div>
      )}

      {/* Success Modal */}
      <DialogModal
        isOpen={showSuccessModal}
        onClose={() => setShowSuccessModal(false)}
        title="Success!"
        message={successMessage}
        buttonText="OK"
      />
    </div>
  );
}
