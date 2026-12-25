import { Dialog, DialogPanel, DialogTitle } from "@headlessui/react";
import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import useAxiosSecure from "../../hooks/useAxiosSecure";
import toast from "react-hot-toast";

const FeedbackModal = ({ isOpen, setIsOpen, application }) => {
  const axiosSecure = useAxiosSecure();
  const queryClient = useQueryClient();
  const [feedback, setFeedback] = useState(application?.feedback || "");

  const feedbackMutation = useMutation({
    mutationFn: async () => {
      const { data } = await axiosSecure.put(
        `/moderator/applications/${application._id}/feedback`,
        {
          feedback,
        },
      );
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries(["moderator-applications"]);
      setIsOpen(false);
    },
    onError: (error) => {
      toast.error(
        error.response?.data?.message || "Unable to save application feedback",
      );
    },
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    feedbackMutation.mutate();
  };

  return (
    <Dialog
      open={isOpen}
      onClose={() => setIsOpen(false)}
      className="relative z-50"
    >
      <div className="fixed inset-0 bg-black/40 backdrop-blur-sm" />

      <div className="fixed inset-0 overflow-y-auto">
        <div className="flex min-h-full items-center justify-center p-4">
          <DialogPanel
            className="w-full max-w-lg transform rounded-2xl p-7 shadow-2xl transition-all"
            style={{ backgroundColor: "var(--surface)", color: "var(--ink)" }}
          >
            <div className="flex items-center justify-between mb-6">
              <DialogTitle className="text-xl font-semibold text-gray-900">
                Provide Feedback
              </DialogTitle>
              <button
                onClick={() => setIsOpen(false)}
                className="rounded-lg p-1.5 hover:bg-gray-100 text-gray-500 hover:text-gray-700"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
              <div>
                <p className="text-sm text-gray-600">
                  Applicant:{" "}
                  <span className="font-medium">{application?.userName}</span>
                </p>
              </div>

              <div>
                <label
                  htmlFor="application-feedback"
                  className="block text-sm font-medium text-gray-700 mb-2"
                >
                  Your Feedback
                </label>
                <textarea
                  id="application-feedback"
                  value={feedback}
                  onChange={(e) => setFeedback(e.target.value)}
                  rows={5}
                  maxLength={2000}
                  className="w-full rounded-xl border border-gray-300 px-4 py-3 text-gray-800 placeholder-gray-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 outline-none transition-all resize-none"
                  placeholder="Write your comments, suggestions, or decision rationale here..."
                />
                <p className="mt-1 text-right text-sm text-gray-500">
                  {feedback.length}/2000
                </p>
              </div>

              <div className="flex justify-end gap-4 pt-4">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="px-5 py-2.5 border border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={feedbackMutation.isPending}
                  className="px-6 py-2.5 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-sm hover:shadow"
                >
                  {feedbackMutation.isPending ? "Saving..." : "Submit Feedback"}
                </button>
              </div>
            </form>
          </DialogPanel>
        </div>
      </div>
    </Dialog>
  );
};

export default FeedbackModal;
