const mongoose = require("mongoose");

const { Schema } = mongoose;

const userSchema = new Schema(
  {
    name: { type: String, trim: true, maxlength: 120 },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    image: { type: String, default: "" },
    role: {
      type: String,
      enum: ["student", "provider", "moderator", "admin"],
      default: "student",
      index: true,
    },
    createdAt: { type: Date, default: Date.now },
    last_loggedIn: Date,
  },
  { collection: "users", strict: false, timestamps: false },
);

const scholarshipSchema = new Schema(
  {
    scholarshipName: { type: String, required: true, trim: true },
    universityName: { type: String, required: true, trim: true },
    universityCountry: String,
    universityCity: String,
    universityImage: String,
    universityWorldRank: Number,
    subjectCategory: String,
    scholarshipCategory: String,
    degree: String,
    tuitionFees: { type: Number, min: 0 },
    applicationFees: { type: Number, required: true, min: 0 },
    serviceCharge: { type: Number, min: 0 },
    applicationDeadline: Date,
    scholarshipPostDate: Date,
    postedUserEmail: { type: String, index: true },
    providerUid: { type: String, index: true },
    avgRating: { type: Number, min: 0, max: 5, default: 0 },
    totalReviews: { type: Number, min: 0, default: 0 },
  },
  { collection: "scholarships", strict: false },
);

const applicationSchema = new Schema(
  {
    scholarshipId: {
      type: Schema.Types.ObjectId,
      required: true,
      index: true,
    },
    userEmail: { type: String, required: true, index: true },
    userId: { type: String, index: true },
    applicationStatus: {
      type: String,
      enum: ["pending", "processing", "approved", "rejected", "completed"],
      default: "pending",
      index: true,
    },
    paymentStatus: {
      type: String,
      enum: ["unpaid", "paid", "failed", "refunded"],
      default: "unpaid",
      index: true,
    },
    applicationFees: { type: Number, min: 0 },
    stripeSessionId: String,
    stripePaymentIntentId: String,
    paidAmount: Number,
    paidCurrency: String,
    paidAt: Date,
  },
  { collection: "applications", strict: false },
);
applicationSchema.index(
  { scholarshipId: 1, userEmail: 1 },
  { unique: true, name: "unique_application_per_student_scholarship" },
);

const paymentSchema = new Schema(
  {
    applicationId: {
      type: Schema.Types.ObjectId,
      required: true,
      index: true,
    },
    scholarshipId: {
      type: Schema.Types.ObjectId,
      required: true,
      index: true,
    },
    userEmail: { type: String, required: true, index: true },
    userId: String,
    stripeSessionId: { type: String, required: true, unique: true },
    stripePaymentIntentId: String,
    amount: { type: Number, required: true, min: 0 },
    currency: { type: String, required: true, lowercase: true },
    status: {
      type: String,
      enum: ["paid", "refunded"],
      default: "paid",
      index: true,
    },
    paidAt: { type: Date, required: true },
  },
  { collection: "payments", timestamps: true },
);

const defineModel = (name, schema) =>
  mongoose.models[name] || mongoose.model(name, schema);

module.exports = {
  User: defineModel("User", userSchema),
  Scholarship: defineModel("Scholarship", scholarshipSchema),
  Application: defineModel("Application", applicationSchema),
  Payment: defineModel("Payment", paymentSchema),
};
