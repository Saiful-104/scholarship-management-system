const test = require("node:test");
const assert = require("node:assert/strict");
const { ObjectId } = require("mongodb");
const {
  deleteOwnedReview,
  deleteReviewById,
  findPublicScholarshipReviews,
  getReviewIdentity,
  insertReviewOnce,
  updateOwnedReview,
  updateScholarshipReviewStats,
} = require("../review");

test("review identity uses persisted user profile fields, not request data", () => {
  assert.deepEqual(
    getReviewIdentity({
      user: { name: "Saved Name", image: "https://images.example/saved.png" },
      tokenName: "Verified Token Name",
      userEmail: "student@example.com",
    }),
    {
      userName: "Saved Name",
      userImage: "https://images.example/saved.png",
    },
  );
});

test("review identity falls back to verified token name and email", () => {
  assert.deepEqual(
    getReviewIdentity({
      user: null,
      tokenName: "Verified Token Name",
      userEmail: "student@example.com",
    }),
    { userName: "Verified Token Name", userImage: "" },
  );
  assert.deepEqual(
    getReviewIdentity({
      user: { name: "  " },
      tokenName: "",
      userEmail: "student@example.com",
    }),
    { userName: "student@example.com", userImage: "" },
  );
});

test("inserts a review once and returns the write result", async () => {
  const review = {
    scholarshipId: new ObjectId(),
    userEmail: "student@example.com",
  };
  const insertResult = { insertedId: new ObjectId() };
  const result = await insertReviewOnce({
    review,
    reviewsCollection: {
      insertOne: async document => {
        assert.equal(document, review);
        return insertResult;
      },
    },
  });

  assert.deepEqual(result, { result: insertResult, created: true });
});

test("reports an existing review after a concurrent unique-index conflict", async () => {
  const review = {
    scholarshipId: new ObjectId(),
    userEmail: "student@example.com",
  };
  const existingReview = { ...review, _id: new ObjectId() };
  const result = await insertReviewOnce({
    review,
    reviewsCollection: {
      insertOne: async () => {
        const duplicateError = new Error("Duplicate review");
        duplicateError.code = 11000;
        duplicateError.keyPattern = { scholarshipId: 1, userEmail: 1 };
        throw duplicateError;
      },
      findOne: async filter => {
        assert.deepEqual(filter, {
          scholarshipId: review.scholarshipId,
          userEmail: review.userEmail,
        });
        return existingReview;
      },
    },
  });

  assert.deepEqual(result, { existingReview, created: false });
});

test("does not hide unrelated review insertion failures", async () => {
  const failure = new Error("Database unavailable");
  await assert.rejects(
    insertReviewOnce({
      review: {},
      reviewsCollection: {
        insertOne: async () => {
          throw failure;
        },
      },
    }),
    failure,
  );
});

test("public scholarship reviews select only fields displayed on the public page", async () => {
  const scholarshipId = new ObjectId();
  let query;
  let options;
  let sort;
  const expectedReviews = [{ _id: new ObjectId(), ratingPoint: 5 }];
  const result = await findPublicScholarshipReviews(scholarshipId, {
    find: (filter, projectionOptions) => {
      query = filter;
      options = projectionOptions;
      return {
        sort: sortOrder => {
          sort = sortOrder;
          return { toArray: async () => expectedReviews };
        },
      };
    },
  });

  assert.deepEqual(query, { scholarshipId });
  assert.deepEqual(options.projection, {
    userName: 1,
    userImage: 1,
    ratingPoint: 1,
    reviewDate: 1,
    reviewComment: 1,
  });
  assert.deepEqual(sort, { reviewDate: -1 });
  assert.equal(result, expectedReviews);
});

const createCollections = (scholarshipId, stats) => {
  let scholarshipUpdate;
  const reviewsCollection = {
    aggregate: pipeline => {
      assert.deepEqual(pipeline[0], { $match: { scholarshipId } });
      return { toArray: async () => (stats ? [stats] : []) };
    },
  };
  const scholarshipsCollection = {
    updateOne: async (filter, update) => {
      scholarshipUpdate = { filter, update };
      return { matchedCount: 1, modifiedCount: 1 };
    },
  };

  return {
    reviewsCollection,
    scholarshipsCollection,
    getScholarshipUpdate: () => scholarshipUpdate,
  };
};

test("updates the scholarship rating from the current review aggregate", async () => {
  const scholarshipId = new ObjectId();
  const lastReviewDate = new Date("2026-10-20T00:00:00.000Z");
  const collections = createCollections(scholarshipId, {
    totalReviews: 3,
    averageRating: 4.26,
    lastReviewDate,
  });

  const result = await updateScholarshipReviewStats({
    scholarshipId,
    ...collections,
  });

  assert.equal(result.averageRating, 4.3);
  assert.equal(result.totalReviews, 3);
  assert.deepEqual(collections.getScholarshipUpdate(), {
    filter: { _id: scholarshipId },
    update: {
      $set: {
        avgRating: 4.3,
        totalReviews: 3,
        lastReviewDate,
      },
    },
  });
});

test("clears scholarship rating fields when the last review is removed", async () => {
  const scholarshipId = new ObjectId();
  const collections = createCollections(scholarshipId, null);

  const result = await updateScholarshipReviewStats({
    scholarshipId,
    ...collections,
  });

  assert.equal(result.averageRating, 0);
  assert.equal(result.totalReviews, 0);
  assert.deepEqual(collections.getScholarshipUpdate().update.$set, {
    avgRating: 0,
    totalReviews: 0,
    lastReviewDate: null,
  });
});

test("updates only the authenticated owner's review and detects a lost race", async () => {
  const reviewId = new ObjectId();
  const updates = { ratingPoint: 4 };
  let filter;
  let updateDocument;
  const result = await updateOwnedReview({
    id: reviewId.toString(),
    userEmail: "student@example.com",
    updates,
    reviewsCollection: {
      updateOne: async (updateFilter, updateData) => {
        filter = updateFilter;
        updateDocument = updateData;
        return { matchedCount: 1, modifiedCount: 1 };
      },
    },
  });

  assert.deepEqual(filter, {
    _id: reviewId,
    userEmail: "student@example.com",
  });
  assert.deepEqual(updateDocument, { $set: updates });
  assert.equal(result.result.matchedCount, 1);

  assert.deepEqual(
    await updateOwnedReview({
      id: reviewId.toString(),
      userEmail: "student@example.com",
      updates,
      reviewsCollection: {
        updateOne: async () => ({ matchedCount: 0, modifiedCount: 0 }),
      },
    }),
    {
      statusCode: 409,
      message: "Review changed or was removed; refresh and try again",
    },
  );
});

test("deletes only the authenticated owner's review and detects a lost race", async () => {
  const reviewId = new ObjectId();
  let filter;
  const result = await deleteOwnedReview({
    id: reviewId.toString(),
    userEmail: "student@example.com",
    reviewsCollection: {
      deleteOne: async deleteFilter => {
        filter = deleteFilter;
        return { deletedCount: 1 };
      },
    },
  });

  assert.deepEqual(filter, {
    _id: reviewId,
    userEmail: "student@example.com",
  });
  assert.equal(result.result.deletedCount, 1);

  assert.deepEqual(
    await deleteOwnedReview({
      id: reviewId.toString(),
      userEmail: "student@example.com",
      reviewsCollection: {
        deleteOne: async () => ({ deletedCount: 0 }),
      },
    }),
    {
      statusCode: 409,
      message: "Review changed or was removed; refresh and try again",
    },
  );
});

test("moderator review deletion detects a review removed before the write", async () => {
  const reviewId = new ObjectId();
  let filter;
  const result = await deleteReviewById({
    id: reviewId.toString(),
    reviewsCollection: {
      deleteOne: async deleteFilter => {
        filter = deleteFilter;
        return { deletedCount: 1 };
      },
    },
  });
  assert.deepEqual(filter, { _id: reviewId });
  assert.equal(result.result.deletedCount, 1);

  assert.deepEqual(
    await deleteReviewById({
      id: reviewId.toString(),
      reviewsCollection: {
        deleteOne: async () => ({ deletedCount: 0 }),
      },
    }),
    {
      statusCode: 409,
      message: "Review changed or was removed; refresh and try again",
    },
  );
});
