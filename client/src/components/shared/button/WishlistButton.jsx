import { FaHeart, FaRegHeart } from "react-icons/fa";
import { useWishlist } from "../../../hooks/useWishlist";
import LoadingSpinner from "../LoadingSpinner";


const WishlistButton = ({ scholarship, size = "medium" }) => {
  const { isInWishlist, toggleWishlist, isAdding, isRemoving } = useWishlist();
  const isSaved = isInWishlist(scholarship?._id);
  const isLoading = isAdding || isRemoving;

  const sizeClasses = {
    small: "text-lg p-2",
    medium: "text-xl p-3",
    large: "text-2xl p-4",
  };

  if (isLoading) {
    return (
      <button
        disabled
        className={`rounded-full bg-white shadow-md ${sizeClasses[size]} text-gray-400`}
      >
        <LoadingSpinner size="small" />
      </button>
    );
  }

  return (
    <button
      onClick={() => toggleWishlist(scholarship)}
      className={`rounded-full bg-white shadow-md hover:shadow-lg transition-all duration-200 ${
        isSaved
          ? "text-red-500 hover:text-red-600"
          : "text-gray-400 hover:text-red-500"
      } ${sizeClasses[size]}`}
      disabled={isLoading}
      aria-label={isSaved ? "Remove from wishlist" : "Add to wishlist"}
      title={isSaved ? "Remove from wishlist" : "Save to wishlist"}
    >
      {isSaved ? <FaHeart /> : <FaRegHeart />}
    </button>
  );
};

export default WishlistButton;