import axios from "axios";
import { getAuth } from "firebase/auth";
import { app } from "../firebase/firebase.config";

const scholarshipImageOptions = {
  maxSizeBytes: 5 * 1024 * 1024,
  allowedTypes: ["image/png", "image/jpeg", "image/webp"],
};

export const getImageValidationError = (
  imageData,
  {
    maxSizeBytes = scholarshipImageOptions.maxSizeBytes,
    allowedTypes = scholarshipImageOptions.allowedTypes,
  } = {},
) => {
  if (!imageData) {
    return "An image file is required for upload";
  }
  if (!allowedTypes.includes(imageData.type)) {
    return "Choose a PNG, JPG, or WEBP image";
  }
  if (imageData.size > maxSizeBytes) {
    return `Image must be no larger than ${maxSizeBytes / (1024 * 1024)}MB`;
  }
  return null;
};

export const getAuthErrorMessage = (error, action) => {
  const messages = {
    "auth/invalid-credential":
      "Email or password is incorrect. If you are new, create an account first.",
    "auth/user-not-found": "No account found. Please sign up first.",
    "auth/email-already-in-use":
      "This email already has an account. Please log in instead.",
    "auth/weak-password": "Choose a password with at least 6 characters.",
    "auth/invalid-email": "Enter a valid email address.",
    "auth/network-request-failed":
      "Connection failed. Check your internet and try again.",
  };
  return (
    messages[error?.code] ||
    error?.response?.data?.message ||
    error?.message ||
    `${action} failed. Please try again.`
  );
};

export const imageUpload = async (imageData, options) => {
  const validationError = getImageValidationError(imageData, options);
  if (validationError) throw new Error(validationError);
  const formData = new FormData();
  formData.append("image", imageData);
  const { data } = await axios.post(
    `https://api.imgbb.com/1/upload?key=${import.meta.env.VITE_IMGBB_API_KEY}`,
    formData,
  );
  const imageUrl = data?.data?.display_url;
  if (!data?.success || typeof imageUrl !== "string" || !imageUrl) {
    throw new Error("Image upload failed; please try again");
  }
  return imageUrl;
};

   export const saveOrUpdateUser = async(userData)=>{
      const user = getAuth(app).currentUser;
      if (!user) {
        throw new Error("Sign in before saving your account");
      }
      const token = await user.getIdToken();
      const {data} =  await axios.post(
        `${import.meta.env.VITE_API_URL}/users`,
        userData,
        { headers: { Authorization: `Bearer ${token}` } },
      );
      return data;
   }