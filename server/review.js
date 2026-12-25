const { ObjectId } = require("mongodb");

const publicReviewProjection = {
  userName: 1,
  userImage: 1,
  ratingPoint: 1,
  reviewDate: 1,
  reviewComment: 1,
};

const getReviewIdentity = ({ user, tokenName, userEmail }) => ({
  userName:
    (typeof user?.name === "string" && user.name.trim()) ||
    (typeof tokenName === "string" && tokenName.trim()) ||
    userEmail,
  userImage: typeof user?.image === "string" ? user.image : "",
});

const findPublicScholarshipReviews = async (
  scholarshipId,
  reviewsCollection,
) =>
  reviewsCollection
    .find(
      { scholarshipId },
      { projection: publicReviewProjection },
    )
    .sort({ reviewDate: -1 })
    .toArray();

const insertReviewOnce = async ({ review, reviewsCollection }) => {
  try {
    const result = await reviewsCollection.insertOne(review);
    return { result, created: true };
  } catch (error) {
    const duplicateReview =
      error.code === 11000 &&
      error.keyPattern?.scholarshipId === 1 &&
      error.keyPattern?.userEmail === 1;
    if (!duplicateReview) throw error;

    const existingReview = await reviewsCollection.findOne({
      scholarshipId: review.scholarshipId,
      userEmail: review.userEmail,
    });
    if (!existingReview) throw error;

    return { existingReview, created: false };
  }
};

const updateScholarshipReviewStats = async ({
  scholarshipId,
  reviewsCollection,
  scholarshipsCollection,
}) => {
  const [stats] = await reviewsCollection
    .aggregate([
      { $match: { scholarshipId } },
      {
        $group: {
          _id: null,
          totalReviews: { $sum: 1 },
          averageRating: { $avg: "$ratingPoint" },
          lastReviewDate: { $max: "$reviewDate" },
        },
      },
    ])
    .toArray();

  const totalReviews = stats?.totalReviews ?? 0;
  const averageRating =
    stats && Number.isFinite(stats.averageRating)
      ? Number(stats.averageRating.toFixed(1))
      : 0;
  const result = await scholarshipsCollection.updateOne(
    { _id: scholarshipId },
    {
      $set: {
        avgRating: averageRating,
        totalReviews,
        lastReviewDate: stats?.lastReviewDate ?? null,
      },
    },
  );

  return { averageRating, totalReviews, result };
};

const updateOwnedReview = async ({
  id,
  userEmail,
  updates,
  reviewsCollection,
}) => {
  const result = await reviewsCollection.updateOne(
    { _id: new ObjectId(id), userEmail },
    { $set: updates },
  );
  if (result.matchedCount === 0) {
    return {
      statusCode: 409,
      message: "Review changed or was removed; refresh and try again",
    };
  }

  return { result };
};

const deleteOwnedReview = async ({
  id,
  userEmail,
  reviewsCollection,
}) => {
  const result = await reviewsCollection.deleteOne({
    _id: new ObjectId(id),
    userEmail,
  });
  if (result.deletedCount === 0) {
    return {
      statusCode: 409,
      message: "Review changed or was removed; refresh and try again",
    };
  }

  return { result };
};

const deleteReviewById = async ({ id, reviewsCollection }) => {
  const result = await reviewsCollection.deleteOne({
    _id: new ObjectId(id),
  });
  if (result.deletedCount === 0) {
    return {
      statusCode: 409,
      message: "Review changed or was removed; refresh and try again",
    };
  }

  return { result };
};

module.exports = {
  deleteOwnedReview,
  deleteReviewById,
  findPublicScholarshipReviews,
  getReviewIdentity,
  insertReviewOnce,
  updateOwnedReview,
  updateScholarshipReviewStats,
};
