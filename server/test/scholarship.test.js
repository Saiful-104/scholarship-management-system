const test = require("node:test");
const assert = require("node:assert/strict");
const {
  createScholarshipSort,
  deleteScholarshipIfUnreferenced,
  escapeRegex,
  findScholarshipById,
  normalizeScholarshipAmounts,
  parseScholarshipListQuery,
} = require("../scholarship");
const { ObjectId } = require("mongodb");

test("refuses to delete a scholarship with linked application records", async () => {
  const id = new ObjectId();
  let deleteCalled = false;
  const result = await deleteScholarshipIfUnreferenced({
    id: id.toString(),
    scholarshipsCollection: {
      findOne: async () => ({ _id: id }),
      deleteOne: async () => {
        deleteCalled = true;
        return { deletedCount: 1 };
      },
    },
    applicationsCollection: {
      findOne: async filter => {
        assert.deepEqual(filter, { scholarshipId: id });
        return { _id: new ObjectId() };
      },
    },
    reviewsCollection: { findOne: async () => null },
    wishlistCollection: { findOne: async () => null },
  });

  assert.deepEqual(result, {
    statusCode: 409,
    message:
      "Cannot delete a scholarship with applications, reviews, or wishlist entries",
  });
  assert.equal(deleteCalled, false);
});

test("deletes a scholarship when it has no linked records", async () => {
  const id = new ObjectId();
  let deleteFilter;
  const result = await deleteScholarshipIfUnreferenced({
    id: id.toString(),
    scholarshipsCollection: {
      findOne: async () => ({ _id: id }),
      deleteOne: async filter => {
        deleteFilter = filter;
        return { deletedCount: 1 };
      },
    },
    applicationsCollection: { findOne: async () => null },
    reviewsCollection: { findOne: async () => null },
    wishlistCollection: { findOne: async () => null },
  });

  assert.deepEqual(result.result, { deletedCount: 1 });
  assert.deepEqual(deleteFilter, { _id: id });
});

test("reports a missing scholarship without deleting it", async () => {
  let deleteCalled = false;
  const result = await deleteScholarshipIfUnreferenced({
    id: new ObjectId().toString(),
    scholarshipsCollection: {
      findOne: async () => null,
      deleteOne: async () => {
        deleteCalled = true;
        return { deletedCount: 0 };
      },
    },
    applicationsCollection: { findOne: async () => null },
    reviewsCollection: { findOne: async () => null },
    wishlistCollection: { findOne: async () => null },
  });

  assert.deepEqual(result, {
    statusCode: 404,
    message: "Scholarship not found",
  });
  assert.equal(deleteCalled, false);
});

test("normalizes scholarship fee values to numbers", () => {
  const result = normalizeScholarshipAmounts(
    {
      applicationFees: "25.50",
      serviceCharge: 0,
      tuitionFees: "1200",
    },
    { requireApplicationFees: true },
  );

  assert.deepEqual(result, {
    data: {
      applicationFees: 25.5,
      serviceCharge: 0,
      tuitionFees: 1200,
    },
  });
});

test("allows a zero application fee", () => {
  assert.deepEqual(
    normalizeScholarshipAmounts(
      { applicationFees: 0 },
      { requireApplicationFees: true },
    ),
    { data: { applicationFees: 0 } },
  );
});

test("rejects missing or invalid fee data", () => {
  assert.deepEqual(
    normalizeScholarshipAmounts({}, { requireApplicationFees: true }),
    { error: "Application fees are required" },
  );
  assert.deepEqual(
    normalizeScholarshipAmounts({ applicationFees: -1 }),
    { error: "applicationFees must be a non-negative number" },
  );
  assert.deepEqual(
    normalizeScholarshipAmounts({ serviceCharge: "not a fee" }),
    { error: "serviceCharge must be a non-negative number" },
  );
  assert.deepEqual(
    normalizeScholarshipAmounts({ applicationFees: "25.555" }),
    { error: "applicationFees must have no more than 2 decimal places" },
  );
  assert.deepEqual(normalizeScholarshipAmounts([]), {
    error: "Scholarship data must be an object",
  });
});

test("normalizes valid currency amounts to exact cents", () => {
  assert.deepEqual(
    normalizeScholarshipAmounts({
      applicationFees: "25.50",
      serviceCharge: "0.10",
      tuitionFees: "1234.56",
    }),
    {
      data: {
        applicationFees: 25.5,
        serviceCharge: 0.1,
        tuitionFees: 1234.56,
      },
    },
  );
});

test("rejects client-supplied scholarship IDs and review aggregates", () => {
  for (const field of ["_id", "avgRating", "totalReviews", "lastReviewDate"]) {
    assert.deepEqual(normalizeScholarshipAmounts({ [field]: 0 }), {
      error: `${field} is managed by the system and cannot be provided`,
    });
  }
});

test("validates scholarship list pagination and sorting parameters", () => {
  assert.deepEqual(parseScholarshipListQuery({}), {
    data: { page: 1, limit: 9, sort: "applicationFees", order: "asc" },
  });
  assert.deepEqual(
    parseScholarshipListQuery({
      page: "2",
      limit: "100",
      sort: "scholarshipPostDate",
      order: "desc",
    }),
    {
      data: {
        page: 2,
        limit: 100,
        sort: "scholarshipPostDate",
        order: "desc",
      },
    },
  );
  assert.deepEqual(parseScholarshipListQuery({ page: "0" }), {
    error: "page must be a positive integer",
  });
  assert.deepEqual(parseScholarshipListQuery({ limit: "101" }), {
    error: "limit cannot exceed 100",
  });
  assert.deepEqual(parseScholarshipListQuery({ sort: "postedUserEmail" }), {
    error: "sort must be applicationFees or scholarshipPostDate",
  });
  assert.deepEqual(parseScholarshipListQuery({ order: "random" }), {
    error: "order must be asc or desc",
  });
  assert.deepEqual(
    parseScholarshipListQuery({ page: "9007199254740991", limit: "100" }),
    { error: "page is outside the supported range" },
  );
});

test("maps validated scholarship sort and direction to MongoDB sort order", () => {
  assert.deepEqual(
    createScholarshipSort({
      sort: "applicationFees",
      order: "asc",
    }),
    { applicationFees: 1 },
  );
  assert.deepEqual(
    createScholarshipSort({
      sort: "applicationFees",
      order: "desc",
    }),
    { applicationFees: -1 },
  );
  assert.deepEqual(
    createScholarshipSort({
      sort: "scholarshipPostDate",
      order: "desc",
    }),
    { scholarshipPostDate: -1 },
  );
});

test("escapes regular-expression syntax in scholarship search text", () => {
  assert.equal(escapeRegex("M.Sc (AI)+ [2026]"), "M\\.Sc \\(AI\\)\\+ \\[2026\\]");
});

test("looks up scholarships with clear invalid-ID and missing-record results", async () => {
  const scholarshipId = new ObjectId();
  let lookupCount = 0;
  let lookupOptions;
  const scholarshipsCollection = {
    findOne: async (query, options) => {
      lookupCount += 1;
      assert.deepEqual(query, { _id: scholarshipId });
      lookupOptions = options;
      return { _id: scholarshipId, scholarshipName: "Test Scholarship" };
    },
  };

  assert.deepEqual(
    await findScholarshipById("invalid-id", scholarshipsCollection),
    { statusCode: 400, message: "Invalid scholarship ID" },
  );
  assert.equal(lookupCount, 0);

  assert.deepEqual(
    await findScholarshipById(
      scholarshipId.toString(),
      scholarshipsCollection,
    ),
    {
      scholarship: {
        _id: scholarshipId,
        scholarshipName: "Test Scholarship",
      },
    },
  );
  assert.deepEqual(lookupOptions, {
    projection: { postedUserEmail: 0 },
  });
  assert.equal(lookupCount, 1);

  const missingScholarships = {
    findOne: async () => null,
  };
  assert.deepEqual(
    await findScholarshipById(
      scholarshipId.toString(),
      missingScholarships,
    ),
    { statusCode: 404, message: "Scholarship not found" },
  );
});
