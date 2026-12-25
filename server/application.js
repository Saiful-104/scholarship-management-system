const { ObjectId } = require("mongodb");

const applicationFieldLimits = {
  contactNumber: 50,
  address: 500,
  additionalInfo: 2000,
};

const validateApplicationUpdates = updates => {
  if (!updates || typeof updates !== "object" || Array.isArray(updates)) {
    return { error: "Application updates must be an object" };
  }

  const normalized = {};
  for (const [field, maxLength] of Object.entries(applicationFieldLimits)) {
    if (!Object.prototype.hasOwnProperty.call(updates, field)) {
      continue;
    }
    if (typeof updates[field] !== "string") {
      return { error: `${field} must be text` };
    }
    if (updates[field].length > maxLength) {
      return {
        error: `${field} must be no longer than ${maxLength} characters`,
      };
    }
    normalized[field] = updates[field];
  }

  if (Object.keys(normalized).length === 0) {
    return { error: "At least one editable application field is required" };
  }

  return { data: normalized };
};

const findCompletedPaidApplication = async ({
  scholarshipId,
  userEmail,
  applicationsCollection,
}) =>
  applicationsCollection.findOne({
    scholarshipId,
    userEmail,
    applicationStatus: "completed",
    paymentStatus: "paid",
  });

const insertApplicationOnce = async ({
  application,
  applicationsCollection,
}) => {
  try {
    const result = await applicationsCollection.insertOne(application);
    return {
      application: { ...application, _id: result.insertedId },
      created: true,
    };
  } catch (error) {
    const duplicateApplication =
      error.code === 11000 &&
      error.keyPattern?.scholarshipId === 1 &&
      error.keyPattern?.userEmail === 1;
    if (!duplicateApplication) throw error;

    const existingApplication = await applicationsCollection.findOne({
      scholarshipId: application.scholarshipId,
      userEmail: application.userEmail,
    });
    if (!existingApplication) throw error;

    return { application: existingApplication, created: false };
  }
};

const deletePendingUnpaidApplication = async ({
  id,
  userEmail,
  applicationsCollection,
}) => {
  const result = await applicationsCollection.deleteOne({
    _id: new ObjectId(id),
    userEmail,
    applicationStatus: "pending",
    paymentStatus: { $ne: "paid" },
  });

  if (result.deletedCount !== 1) {
    return {
      statusCode: 409,
      message: "Application status changed; refresh before trying again",
    };
  }

  return { result };
};

const updateApplicationFeedback = async ({
  id,
  feedback,
  applicationsCollection,
}) => {
  if (typeof feedback !== "string" || feedback.length > 2000) {
    return {
      statusCode: 400,
      message: "Feedback must be text no longer than 2000 characters",
    };
  }

  const result = await applicationsCollection.updateOne(
    { _id: new ObjectId(id) },
    {
      $set: {
        feedback,
        updatedAt: new Date(),
      },
    },
  );
  if (result.matchedCount === 0) {
    return { statusCode: 404, message: "Application not found" };
  }

  return { result };
};

const updatePaidApplicationStatus = async ({
  id,
  applicationStatus,
  applicationsCollection,
}) => {
  if (!["processing", "completed"].includes(applicationStatus)) {
    return {
      statusCode: 400,
      message: "Status must be processing or completed",
    };
  }

  const objectId = new ObjectId(id);
  const result = await applicationsCollection.updateOne(
    {
      _id: objectId,
      paymentStatus: "paid",
      applicationStatus: { $in: ["pending", "processing"] },
    },
    {
      $set: {
        applicationStatus,
        updatedAt: new Date(),
      },
    },
  );
  if (result.matchedCount === 0) {
    const application = await applicationsCollection.findOne({
      _id: objectId,
    });
    if (!application) {
      return { statusCode: 404, message: "Application not found" };
    }
    if (application.paymentStatus === "paid") {
      return {
        statusCode: 409,
        message: "Completed or rejected applications cannot be reopened",
      };
    }
    return {
      statusCode: 409,
      message: "Only paid applications can be processed or completed",
    };
  }

  return { result };
};

const updatePendingApplication = async ({
  id,
  userEmail,
  updates,
  applicationsCollection,
}) => {
  const result = await applicationsCollection.updateOne(
    {
      _id: new ObjectId(id),
      userEmail,
      applicationStatus: "pending",
      paymentStatus: { $ne: "paid" },
    },
    { $set: updates },
  );

  if (result.matchedCount === 0) {
    return {
      statusCode: 409,
      message: "Application status changed; refresh before trying again",
    };
  }

  return { result };
};

const rejectApplication = async ({ id, applicationsCollection }) => {
  const objectId = new ObjectId(id);
  const result = await applicationsCollection.updateOne(
    {
      _id: objectId,
      paymentStatus: "paid",
      applicationStatus: { $in: ["pending", "processing"] },
    },
    {
      $set: {
        applicationStatus: "rejected",
        updatedAt: new Date(),
      },
    },
  );

  if (result.matchedCount === 0) {
    const application = await applicationsCollection.findOne({
      _id: objectId,
    });
    if (!application) {
      return { statusCode: 404, message: "Application not found" };
    }
    if (application.paymentStatus !== "paid") {
      return {
        statusCode: 409,
        message: "Only paid applications can be rejected",
      };
    }
    return {
      statusCode: 409,
      message: "Completed or rejected applications cannot be changed",
    };
  }

  return { result };
};

module.exports = {
  deletePendingUnpaidApplication,
  findCompletedPaidApplication,
  insertApplicationOnce,
  rejectApplication,
  updateApplicationFeedback,
  updatePaidApplicationStatus,
  updatePendingApplication,
  validateApplicationUpdates,
};
