import { useEffect } from "react";

/**
 * Reusable Dialog Modal Component using DaisyUI
 * @param {boolean} isOpen - Controls modal visibility
 * @param {function} onClose - Function to call when modal is closed
 * @param {string} title - Modal title
 * @param {string|ReactNode} message - Modal message/content
 * @param {string} buttonText - Text for the action button (default: "OK")
 * @param {string} buttonColor - Button color class (default: "bg-purple-600 hover:bg-purple-700")
 * @param {boolean} showCloseButton - Show close button in header (default: true)
 * @param {string} size - Modal size: "sm", "md", "lg", "xl", "2xl", "3xl", "4xl", "5xl", "full" (default: "md")
 */
export default function DialogModal({
  isOpen,
  onClose,
  title,
  message,
  buttonText = "OK",
  buttonColor = "bg-purple-600 hover:bg-purple-700",
  showCloseButton = true,
  size = "md",
}) {
  // Close modal on Escape key
  useEffect(() => {
    const handleEscape = (e) => {
      if (e.key === "Escape" && isOpen) {
        onClose();
      }
    };

    if (isOpen) {
      document.addEventListener("keydown", handleEscape);
      // Prevent body scroll when modal is open
      document.body.style.overflow = "hidden";
    }

    return () => {
      document.removeEventListener("keydown", handleEscape);
      document.body.style.overflow = "unset";
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const sizeClasses = {
    sm: "max-w-sm",
    md: "max-w-md",
    lg: "max-w-lg",
    xl: "max-w-xl",
    "2xl": "max-w-2xl",
    "3xl": "max-w-3xl",
    "4xl": "max-w-4xl",
    "5xl": "max-w-5xl",
    full: "max-w-full",
  };

  return (
    <dialog
      open={isOpen}
      className="modal"
      onClick={(e) => {
        // Close modal when clicking backdrop
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        className={`modal-box ${sizeClasses[size] || sizeClasses.md}`}
        onClick={(e) => e.stopPropagation()}
      >
        {showCloseButton && (
          <form method="dialog">
            <button
              className="btn btn-sm btn-circle btn-ghost absolute right-2 top-2"
              onClick={onClose}
              type="button"
            >
              ✕
            </button>
          </form>
        )}

        {title && (
          <h3 className="font-bold text-lg text-purple-600 mb-4">{title}</h3>
        )}

        <div className="py-4">
          {typeof message === "string" ? (
            <p className="text-gray-700">{message}</p>
          ) : (
            message
          )}
        </div>

        <div className="modal-action">
          <button
            className={`btn text-white border-none ${buttonColor} min-h-0 h-auto py-2 px-6`}
            onClick={onClose}
            type="button"
          >
            {buttonText}
          </button>
        </div>
      </div>

      {/* Backdrop */}
      <form method="dialog" className="modal-backdrop">
        <button onClick={onClose} type="button">
          close
        </button>
      </form>
    </dialog>
  );
}
