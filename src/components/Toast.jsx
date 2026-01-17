import { useEffect, useState } from "react";

/**
 * Reusable Toast Component
 * @param {string} message - Toast message
 * @param {string} type - Toast type: "success", "error", "warning", "info"
 * @param {boolean} show - Controls toast visibility
 * @param {function} onClose - Function to call when toast is closed
 * @param {number} duration - Auto-close duration in milliseconds (default: 5000, 0 = no auto-close)
 */
export default function ToastComponent({
  message,
  type = "info",
  show = false,
  onClose,
  duration = 5000,
}) {
  const [isVisible, setIsVisible] = useState(show);
  const [progress, setProgress] = useState(100);

  useEffect(() => {
    setIsVisible(show);
    if (show) {
      setProgress(100);
    }
  }, [show]);

  useEffect(() => {
    if (isVisible && duration > 0) {
      const startTime = Date.now();
      const interval = setInterval(() => {
        const elapsed = Date.now() - startTime;
        const remaining = Math.max(0, duration - elapsed);
        const progressPercent = (remaining / duration) * 100;
        setProgress(progressPercent);

        if (remaining <= 0) {
          clearInterval(interval);
          setIsVisible(false);
          if (onClose) {
            setTimeout(onClose, 300);
          }
        }
      }, 16); // Update every 16ms for smooth animation (~60fps)

      return () => clearInterval(interval);
    }
  }, [isVisible, duration, onClose]);

  if (!isVisible) return null;

  const handleClose = () => {
    setIsVisible(false);
    if (onClose) {
      setTimeout(onClose, 300);
    }
  };

  const getToastStyles = () => {
    switch (type) {
      case "success":
        return {
          progressColor: "bg-green-500",
          iconBg: "bg-green-500",
          icon: (
            <svg
              className="w-5 h-5 text-white"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M5 13l4 4L19 7"
              />
            </svg>
          ),
        };
      case "error":
        return {
          progressColor: "bg-red-500",
          iconBg: "bg-red-500",
          icon: (
            <svg
              className="w-5 h-5 text-white"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          ),
        };
      case "warning":
        return {
          progressColor: "bg-orange-500",
          iconBg: "bg-orange-500",
          icon: (
            <svg
              className="w-5 h-5 text-white"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
              />
            </svg>
          ),
        };
      case "info":
      default:
        return {
          progressColor: "bg-blue-500",
          iconBg: "bg-blue-500",
          icon: (
            <svg
              className="w-5 h-5 text-white"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
          ),
        };
    }
  };

  const styles = getToastStyles();

  return (
    <div className="fixed bottom-4 right-4 z-50 transition-all duration-300 ease-in-out animate-in slide-in-from-bottom-5">
      <div className="bg-white shadow-lg min-w-[350px] max-w-md flex flex-col overflow-hidden">
        {/* Main Content */}
        <div className="flex items-center gap-4 p-4">
          {/* Icon */}
          <div
            className={`${styles.iconBg} rounded-full w-10 h-10 flex items-center justify-center flex-shrink-0`}
          >
            {styles.icon}
          </div>

          {/* Message */}
          <div className="flex-1 text-gray-900 font-medium text-sm">
            {message}
          </div>

          {/* Close Button */}
          <button
            type="button"
            onClick={handleClose}
            className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-transparent text-gray-400 hover:bg-gray-100 hover:text-gray-600 focus:outline-none transition-colors flex-shrink-0"
            aria-label="Close"
          >
            <svg
              className="h-4 w-4"
              aria-hidden="true"
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 14 14"
            >
              <path
                stroke="currentColor"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="m1 1 6 6m0 0 6 6M7 7l6-6M7 7l-6 6"
              />
            </svg>
          </button>
        </div>

        {/* Progress Bar */}
        {duration > 0 && (
          <div className="h-1 bg-gray-200 w-full">
            <div
              className={`h-full ${styles.progressColor} transition-all ease-linear`}
              style={{ width: `${progress}%` }}
            />
          </div>
        )}
      </div>
    </div>
  );
}
