import { Dialog, DialogPanel, DialogTitle } from "@headlessui/react";
import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
//import useAxiosSecure from '../../hooks/useAxiosSecure'
import toast from "react-hot-toast";
import useAxiosSecure from "../../hooks/useAxiosSecure";

const AddReviewModal = ({ setIsOpen, isOpen, application }) => {
  const axiosSecure = useAxiosSecure();
  const queryClient = useQueryClient();
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");

  const addReviewMutation = useMutation({
    mutationFn: async (reviewData) => {
      const { data } = await axiosSecure.post("/reviews", reviewData);
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries(["my-applications"]);
      queryClient.invalidateQueries(["my-reviews"]);
      queryClient.invalidateQueries({ queryKey: ["reviews"] });
      queryClient.invalidateQueries({ queryKey: ["scholarship"] });
      queryClient.invalidateQueries({ queryKey: ["top-scholarships"] });
      queryClient.invalidateQueries({ queryKey: ["all-scholarships"] });
      toast.success("Review added successfully");
      setIsOpen(false);
      setComment("");
      setRating(5);
    },
    onError: (error) => {
      console.error("Review error:", error);
      toast.error(error.response?.data?.message || "Failed to add review");
    },
  });

  const handleSubmit = (e) => {
    e.preventDefault();

    if (!comment.trim()) {
      toast.error("Please write a comment");
      return;
    }

    const reviewData = {
      scholarshipId: application.scholarshipId,
      ratingPoint: rating,
      reviewComment: comment,
    };

    addReviewMutation.mutate(reviewData);
  };

  return (
    <Dialog
      open={isOpen}
      as="div"
      className="relative z-50 focus:outline-none"
      onClose={() => setIsOpen(false)}
    >
      <div className="fixed inset-0 bg-black/30" />
      <div className="fixed inset-0 z-10 w-screen overflow-y-auto">
        <div className="flex min-h-full items-center justify-center p-4">
          <DialogPanel
            className="w-full max-w-md rounded-xl shadow-2xl p-6"
            style={{ backgroundColor: "var(--surface)", color: "var(--ink)" }}
          >
            <div
              className="flex justify-between items-center mb-6 border-b pb-4"
              style={{ borderColor: "var(--line-soft)" }}
            >
              <DialogTitle as="h3" className="text-xl font-bold">
                Add Review for {application?.universityName}
              </DialogTitle>
              <button
                onClick={() => setIsOpen(false)}
                className="text-xl"
                style={{ color: "var(--ink-muted)" }}
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="space-y-6">
                <div>
                  <label
                    className="block text-sm font-medium mb-3"
                    style={{ color: "var(--ink)" }}
                  >
                    How would you rate your experience?
                  </label>
                  <div className="flex justify-center space-x-2 mb-2">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setRating(star)}
                        className={`text-3xl transition-transform hover:scale-110 ${
                          star <= rating ? "text-yellow-500" : "text-gray-300"
                        }`}
                      >
                        ★
                      </button>
                    ))}
                  </div>
                  <p
                    className="text-center text-sm"
                    style={{ color: "var(--ink-muted)" }}
                  >
                    {rating === 5
                      ? "Excellent"
                      : rating === 4
                        ? "Good"
                        : rating === 3
                          ? "Average"
                          : rating === 2
                            ? "Poor"
                            : "Very Poor"}
                  </p>
                </div>

                <div>
                  <label
                    className="block text-sm font-medium mb-2"
                    style={{ color: "var(--ink)" }}
                  >
                    Your Review
                  </label>
                  <textarea
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    className="mt-1 block w-full border rounded-lg p-3 focus:ring-2 focus:border-blue-500"
                    style={{
                      backgroundColor: "var(--surface-muted)",
                      borderColor: "var(--line)",
                      color: "var(--ink)",
                    }}
                    rows="4"
                    maxLength={2000}
                    placeholder="Share your experience with this scholarship application process..."
                    required
                  />
                  <p
                    className="text-xs mt-1"
                    style={{ color: "var(--ink-soft)" }}
                  >
                    {comment.length}/2000 characters. Your review will help
                    other students.
                  </p>
                </div>

                <div
                  className="flex justify-end space-x-3 pt-4 border-t"
                  style={{ borderColor: "var(--line-soft)" }}
                >
                  <button
                    type="button"
                    onClick={() => setIsOpen(false)}
                    className="px-4 py-2 border rounded-lg transition-colors"
                    style={{ borderColor: "var(--line)", color: "var(--ink)" }}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={addReviewMutation.isPending}
                    className="px-4 py-2 text-white rounded-lg disabled:opacity-50 transition-colors"
                    style={{ backgroundColor: "var(--success)" }}
                  >
                    {addReviewMutation.isPending
                      ? "Submitting..."
                      : "Submit Review"}
                  </button>
                </div>
              </div>
            </form>
          </DialogPanel>
        </div>
      </div>
    </Dialog>
  );
};

export default AddReviewModal;
