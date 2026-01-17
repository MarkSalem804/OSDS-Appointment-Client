import { useState } from "react";
import {
  Dropdown,
  DropdownDivider,
  DropdownHeader,
  DropdownItem,
} from "flowbite-react";
import { X } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

/**
 * Reusable Dropdown Component using Flowbite React
 * Desktop: Shows as dropdown
 * Mobile: Shows as scrollable modal
 * @param {string|ReactNode} label - Button label text
 * @param {ReactNode} trigger - Custom trigger element (optional, overrides label)
 * @param {object} header - Header object with title and subtitle (optional)
 *   - title: string - Header title text
 *   - subtitle: string - Header subtitle text
 * @param {Array} items - Array of dropdown items
 *   Each item can have:
 *   - label: string - Item text
 *   - onClick: function - Click handler
 *   - icon: ReactNode - Optional icon
 *   - disabled: boolean - Disable the item
 *   - divider: boolean - Render as divider instead of item
 *   - id/value/name: string - Unique identifier
 * @param {string} placement - Dropdown placement: "top", "bottom", "left", "right", "bottom-start", "bottom-end", etc. (default: "bottom")
 * @param {boolean} dismissOnClick - Close dropdown when item is clicked (default: true)
 * @param {function} onItemClick - Global callback function when any item is clicked (receives item data)
 * @param {string} buttonClassName - Additional CSS classes for the dropdown button
 * @param {boolean} disabled - Disable the dropdown button
 * @param {string} modalTitle - Title for mobile modal (default: "Select Option")
 */
export default function DropdownComponent({
  label,
  trigger,
  header,
  items = [],
  placement = "bottom",
  dismissOnClick = true,
  onItemClick,
  buttonClassName = "",
  disabled = false,
  modalTitle = "Select Option",
}) {
  const [showMobileModal, setShowMobileModal] = useState(false);

  const handleItemClick = (item) => {
    // Call item's specific onClick if provided
    if (item.onClick) {
      item.onClick(item);
    }
    // Call global onItemClick if provided
    if (onItemClick) {
      onItemClick(item);
    }
    // Close mobile modal if open
    if (showMobileModal) {
      setShowMobileModal(false);
    }
  };

  // Custom trigger button that matches form input styling
  // Use div instead of button to avoid nested buttons when used with Flowbite Dropdown
  const customTriggerButton = trigger || (
    <div
      className={`w-full px-4 py-3 text-left text-gray-700 bg-white border-2 rounded-lg focus:outline-none focus:border-purple-600 transition-colors flex items-center justify-between ${
        disabled ? "opacity-50 cursor-not-allowed" : "cursor-pointer"
      } ${buttonClassName || ""}`}
    >
      <span className={disabled ? "text-gray-400" : ""}>
        {trigger || label}
      </span>
      <svg
        className={`w-4 h-4 ml-2 flex-shrink-0 ${
          disabled ? "text-gray-400" : "text-gray-500"
        }`}
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M19 9l-7 7-7-7"
        />
      </svg>
    </div>
  );

  return (
    <>
      <div className="w-full">
        {/* Desktop: Dropdown */}
        <div className="hidden md:block">
          <Dropdown
            label={customTriggerButton}
            placement={placement}
            dismissOnClick={dismissOnClick}
          >
            {header && (
              <DropdownHeader>
                {header.title && (
                  <span className="block text-sm">{header.title}</span>
                )}
                {header.subtitle && (
                  <span className="block truncate text-sm font-medium">
                    {header.subtitle}
                  </span>
                )}
              </DropdownHeader>
            )}

            {header && items.length > 0 && <DropdownDivider />}

            {items.map((item, index) => {
              if (item.divider) {
                return <DropdownDivider key={`divider-${index}`} />;
              }

              return (
                <DropdownItem
                  key={item.id || item.value || item.name || index}
                  onClick={() => handleItemClick(item)}
                  icon={item.icon}
                  disabled={item.disabled}
                  className={item.className}
                >
                  {item.label || item.text || item.name}
                </DropdownItem>
              );
            })}
          </Dropdown>
        </div>

        {/* Mobile: Button that opens modal */}
        <div className="md:hidden">
          <button
            type="button"
            onClick={() => !disabled && setShowMobileModal(true)}
            disabled={disabled}
            className={`w-full px-3 py-2.5 text-sm text-left text-gray-700 bg-white border-2 rounded-lg focus:outline-none focus:border-purple-600 transition-colors flex items-center justify-between ${
              disabled ? "opacity-50 cursor-not-allowed" : "cursor-pointer"
            } ${buttonClassName || ""}`}
          >
            <span
              className={`${disabled ? "text-gray-400" : ""} truncate text-sm`}
            >
              {trigger || label}
            </span>
            <svg
              className={`w-3.5 h-3.5 ml-2 flex-shrink-0 ${
                disabled ? "text-gray-400" : "text-gray-500"
              }`}
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M19 9l-7 7-7-7"
              />
            </svg>
          </button>
        </div>
      </div>

      {/* Mobile Modal */}
      <AnimatePresence>
        {showMobileModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 md:hidden"
            onClick={() => setShowMobileModal(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              transition={{ duration: 0.3 }}
              className="bg-white rounded-2xl w-full max-w-md max-h-[80vh] flex flex-col overflow-hidden shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Modal Header */}
              <div className="bg-purple-600 text-white p-3 md:p-4 flex items-center justify-between flex-shrink-0">
                <h3 className="text-base md:text-lg font-semibold">
                  {header?.title || modalTitle}
                </h3>
                <button
                  type="button"
                  onClick={() => setShowMobileModal(false)}
                  className="p-1 hover:bg-purple-700 rounded transition-colors"
                >
                  <X className="w-4 h-4 md:w-5 md:h-5" />
                </button>
              </div>

              {/* Modal Subtitle (if provided) */}
              {header?.subtitle && (
                <div className="bg-purple-50 px-3 md:px-4 py-2 flex-shrink-0">
                  <p className="text-xs md:text-sm text-purple-700 truncate">
                    {header.subtitle}
                  </p>
                </div>
              )}

              {/* Modal Content - Scrollable */}
              <div
                className="flex-1 overflow-y-auto min-h-0"
                style={{ maxHeight: "calc(80vh - 100px)" }}
              >
                <div className="p-3 md:p-4">
                  {items.length === 0 ? (
                    <p className="text-xs md:text-sm text-gray-500 text-center py-8">
                      No options available
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {items.map((item, index) => {
                        if (item.divider) {
                          return (
                            <div
                              key={`divider-${index}`}
                              className="border-t border-gray-200 my-2"
                            />
                          );
                        }

                        return (
                          <button
                            key={item.id || item.value || item.name || index}
                            type="button"
                            onClick={() => handleItemClick(item)}
                            disabled={item.disabled}
                            className={`w-full text-left px-3 py-2.5 md:px-4 md:py-3 rounded-lg border-2 transition-colors text-sm md:text-base ${
                              item.disabled
                                ? "opacity-50 cursor-not-allowed border-gray-200"
                                : item.className
                                ? item.className
                                : "cursor-pointer border-gray-200 hover:border-purple-300 hover:bg-purple-50"
                            }`}
                          >
                            <div className="flex items-center gap-2">
                              {item.icon && (
                                <span className="flex-shrink-0">
                                  {item.icon}
                                </span>
                              )}
                              <p className="font-medium truncate">
                                {item.label || item.text || item.name}
                              </p>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
