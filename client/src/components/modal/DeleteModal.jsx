import { Dialog, DialogPanel, DialogTitle } from "@headlessui/react";
import { AlertTriangle, X, CheckCircle2 } from "lucide-react";

const DeleteModal = ({
  closeModal,
  isOpen,
  confirmDelete,
  itemName,
  itemType = "item",
  isLoading = false,
}) => {
  const itemDescriptions = {
    application: "This will permanently remove the unpaid application.",
    review: "This will permanently remove the review.",
    scholarship:
      "This will permanently remove the scholarship. Existing applications, reviews, and wishlist entries are preserved, and prevent deletion.",
    user: "This will permanently remove the user account.",
  };
  const itemLabel = itemType.replace(/s$/, "");

  return (
    <Dialog
      open={isOpen}
      as="div"
      className="relative z-50"
      onClose={closeModal}
    >
      {/* Backdrop */}
      <div className="fixed inset-0 bg-black/30 backdrop-blur-sm transition-opacity" />

      <div className="fixed inset-0 z-50 overflow-y-auto">
        <div className="flex min-h-full items-center justify-center p-4">
          <DialogPanel
            transition
            className="relative w-full max-w-md transform overflow-hidden rounded-2xl p-6 shadow-2xl transition-all duration-300 ease-out data-[closed]:scale-95 data-[closed]:opacity-0"
            style={{ backgroundColor: "var(--surface)", color: "var(--ink)" }}
          >
            {/* Close Button */}
            <button
              onClick={closeModal}
              className="absolute right-4 top-4 z-10 rounded-full p-2 transition-colors duration-200"
              style={{
                backgroundColor: "var(--surface-subtle)",
                color: "var(--ink-muted)",
              }}
            >
              <X className="w-5 h-5" />
            </button>

            {/* Warning Icon */}
            <div className="mx-auto w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mb-6">
              <AlertTriangle className="w-8 h-8 text-red-600" />
            </div>

            {/* Content */}
            <div className="text-center">
              <DialogTitle
                as="h3"
                className="text-xl font-bold text-gray-900 mb-2"
              >
                Delete {itemLabel}
              </DialogTitle>

              <div className="mt-4">
                <p className="text-gray-600 mb-2">
                  Are you sure you want to delete
                </p>
                <p className="font-semibold text-lg text-gray-900 mb-6 px-4 py-2 bg-gray-50 rounded-lg inline-block">
                  "{itemName}"
                </p>
                <p className="text-sm text-gray-500">
                  {itemDescriptions[itemType] ||
                    "This action cannot be undone."}
                </p>
              </div>

              {/* Actions */}
              <div className="mt-8 flex flex-col sm:flex-row gap-3">
                <button
                  type="button"
                  onClick={closeModal}
                  disabled={isLoading}
                  className="flex-1 px-4 py-3 border border-gray-300 text-gray-700 font-medium rounded-lg hover:bg-gray-50 transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-gray-500 focus:ring-offset-2"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={confirmDelete}
                  disabled={isLoading}
                  className="flex-1 px-4 py-3 bg-gradient-to-r from-red-500 to-red-600 text-white font-medium rounded-lg hover:from-red-600 hover:to-red-700 transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 shadow-sm flex items-center justify-center space-x-2"
                >
                  {isLoading ? (
                    <span>Deleting...</span>
                  ) : (
                    <>
                      <CheckCircle2 className="w-5 h-5" />
                      <span>Yes, Delete</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </DialogPanel>
        </div>
      </div>
    </Dialog>
  );
};

export default DeleteModal;
