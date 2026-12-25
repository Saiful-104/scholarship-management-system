import { Dialog, DialogPanel, DialogTitle } from "@headlessui/react";
import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import useAxiosSecure from "../../hooks/useAxiosSecure";
import { Star, X, Loader2, Sparkles, MessageSquare } from "lucide-react";

const EditReviewModal = ({ setIsOpen, isOpen, review }) => {
  const axiosSecure = useAxiosSecure();
  const queryClient = useQueryClient();

  const [rating, setRating] = useState(() => review?.ratingPoint || 5);
  const [comment, setComment] = useState(() => review?.reviewComment || "");
  const [hoverRating, setHoverRating] = useState(0);

  const editMutation = useMutation({
    mutationFn: async (data) => {
      const response = await axiosSecure.put(`/reviews/${review._id}`, data);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries(["my-reviews"]);
      queryClient.invalidateQueries({ queryKey: ["reviews"] });
      queryClient.invalidateQueries({ queryKey: ["scholarship"] });
      queryClient.invalidateQueries({ queryKey: ["top-scholarships"] });
      queryClient.invalidateQueries({ queryKey: ["all-scholarships"] });
      toast.success("🎉 Review updated successfully!");
      setIsOpen(false);
    },
    onError: (error) => {
      console.error("Edit error:", error);
      toast.error(
        error.response?.data?.message || "Failed to update review",
      );
    },
  });

  const handleSubmit = (e) => {
    e.preventDefault();

    if (!comment.trim()) {
      toast.error("Please write a comment");
      return;
    }

    const updateData = {
      ratingPoint: rating,
      reviewComment: comment,
    };

    editMutation.mutate(updateData);
  };

  const getRatingLabel = (rating) => {
    switch (rating) {
      case 5:
        return "Excellent";
      case 4:
        return "Very Good";
      case 3:
        return "Good";
      case 2:
        return "Fair";
      case 1:
        return "Poor";
      default:
        return "";
    }
  };

  return (
    <Dialog
      open={isOpen}
      as="div"
      className="relative z-50"
      onClose={() => setIsOpen(false)}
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
              onClick={() => setIsOpen(false)}
              className="absolute right-4 top-4 z-10 rounded-full p-2 transition-colors duration-200"
              style={{
                backgroundColor: "var(--surface-subtle)",
                color: "var(--ink-muted)",
              }}
            >
              <X className="w-5 h-5" />
            </button>

            {/* Header */}
            <div className="mb-8 text-center">
              <div className="mx-auto w-12 h-12 bg-gradient-to-r from-purple-100 to-pink-100 rounded-full flex items-center justify-center mb-4">
                <MessageSquare className="w-6 h-6 text-purple-600" />
              </div>
              <DialogTitle as="h3" className="text-xl font-bold text-gray-900">
                Edit Your Review
              </DialogTitle>
              <p className="text-gray-600 mt-2">
                Update your thoughts about this scholarship
              </p>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="space-y-6">
                {/* Rating */}
                <div className="space-y-3">
                  <label className="block text-sm font-medium text-gray-700">
                    How would you rate it?
                  </label>
                  <div className="flex flex-col items-center space-y-3">
                    <div className="flex space-x-1">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          onClick={() => setRating(star)}
                          onMouseEnter={() => setHoverRating(star)}
                          onMouseLeave={() => setHoverRating(0)}
                          className="transform hover:scale-110 transition-transform duration-200"
                        >
                          <Star
                            className={`w-10 h-10 ${
                              star <= (hoverRating || rating)
                                ? "text-yellow-500 fill-yellow-500"
                                : "text-gray-300"
                            }`}
                          />
                        </button>
                      ))}
                    </div>
                    <div className="text-center">
                      <p className="text-lg font-semibold text-gray-900">
                        {getRatingLabel(rating)}
                      </p>
                      <p className="text-sm text-gray-500 mt-1">
                        Selected: {rating} out of 5 stars
                      </p>
                    </div>
                  </div>
                </div>

                {/* Comment */}
                <div className="space-y-3">
                  <label className="flex items-center space-x-2 text-sm font-medium text-gray-700">
                    <MessageSquare className="w-4 h-4" />
                    <span>Your Review Comment</span>
                  </label>
                  <div className="relative">
                    <textarea
                      value={comment}
                      onChange={(e) => setComment(e.target.value)}
                      maxLength={2000}
                      className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all duration-200 bg-gray-50/50 hover:bg-white"
                      rows="5"
                      placeholder="Share your experience with this scholarship..."
                      required
                    />
                    <div className="absolute -bottom-6 right-0 text-xs text-gray-500">
                      {comment.length}/2000 characters
                    </div>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex flex-col sm:flex-row gap-3 pt-6">
                  <button
                    type="button"
                    onClick={() => setIsOpen(false)}
                    className="flex-1 px-4 py-3 border border-gray-300 text-gray-700 font-medium rounded-xl hover:bg-gray-50 transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-gray-500 focus:ring-offset-2"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={editMutation.isPending || !comment.trim()}
                    className="flex-1 px-4 py-3 bg-gradient-to-r from-purple-500 to-pink-600 text-white font-medium rounded-xl hover:from-purple-600 hover:to-pink-700 transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:ring-offset-2 shadow-sm hover:shadow disabled:opacity-70 disabled:cursor-not-allowed flex items-center justify-center space-x-2"
                  >
                    {editMutation.isPending ? (
                      <>
                        <Loader2 className="w-5 h-5 animate-spin" />
                        <span>Saving...</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-5 h-5" />
                        <span>Update Review</span>
                      </>
                    )}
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

export default EditReviewModal;
