const { ObjectId } = require("mongodb");

const amountFields = ["applicationFees", "serviceCharge", "tuitionFees"];
const systemManagedScholarshipFields = [
  "_id",
  "avgRating",
  "totalReviews",
  "lastReviewDate",
];
const scholarshipListDefaults = {
  page: 1,
  limit: 9,
  sort: "applicationFees",
  order: "asc",
};

const parseScholarshipListQuery = params => {
  const parsed = { ...scholarshipListDefaults };

  for (const field of ["page", "limit"]) {
    if (params[field] === undefined) {
      continue;
    }
    if (
      typeof params[field] !== "string" ||
      !/^[1-9]\d*$/.test(params[field])
    ) {
      return { error: `${field} must be a positive integer` };
    }
    const value = Number(params[field]);
    if (!Number.isSafeInteger(value)) {
      return { error: `${field} is outside the supported range` };
    }
    parsed[field] = value;
  }

  if (parsed.limit > 100) {
    return { error: "limit cannot exceed 100" };
  }
  if (!Number.isSafeInteger((parsed.page - 1) * parsed.limit)) {
    return { error: "page is outside the supported range" };
  }

  if (params.sort !== undefined) {
    if (
      typeof params.sort !== "string" ||
      !["applicationFees", "scholarshipPostDate"].includes(params.sort)
    ) {
      return { error: "sort must be applicationFees or scholarshipPostDate" };
    }
    parsed.sort = params.sort;
  }
  if (params.order !== undefined) {
    if (
      typeof params.order !== "string" ||
      !["asc", "desc"].includes(params.order)
    ) {
      return { error: "order must be asc or desc" };
    }
    parsed.order = params.order;
  }

  if (params.search !== undefined) {
    if (typeof params.search !== "string" || params.search.length > 100) {
      return { error: "search must be text no longer than 100 characters" };
    }
    parsed.search = params.search.trim();
  }

  for (const field of ["category", "subject", "country", "degree"]) {
    if (params[field] === undefined) {
      continue;
    }
    if (typeof params[field] !== "string" || params[field].length > 100) {
      return { error: `${field} must be text no longer than 100 characters` };
    }
    parsed[field] = params[field];
  }

  return { data: parsed };
};

const createScholarshipSort = ({ sort, order }) => ({
  [sort]: order === "desc" ? -1 : 1,
});

const escapeRegex = value => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const normalizeScholarshipAmounts = (
  scholarshipData,
  { requireApplicationFees = false } = {},
) => {
  if (
    !scholarshipData ||
    typeof scholarshipData !== "object" ||
    Array.isArray(scholarshipData)
  ) {
    return { error: "Scholarship data must be an object" };
  }

  const managedField = systemManagedScholarshipFields.find(field =>
    Object.prototype.hasOwnProperty.call(scholarshipData, field),
  );
  if (managedField) {
    return {
      error: `${managedField} is managed by the system and cannot be provided`,
    };
  }

  if (
    requireApplicationFees &&
    !Object.prototype.hasOwnProperty.call(scholarshipData, "applicationFees")
  ) {
    return { error: "Application fees are required" };
  }

  const normalized = { ...scholarshipData };
  for (const field of amountFields) {
    if (!Object.prototype.hasOwnProperty.call(scholarshipData, field)) {
      continue;
    }

    const rawAmount = scholarshipData[field];
    const amount =
      typeof rawAmount === "number"
        ? rawAmount
        : typeof rawAmount === "string" && rawAmount.trim()
          ? Number(rawAmount)
          : Number.NaN;

    if (!Number.isFinite(amount) || amount < 0) {
      return {
        error: `${field} must be a non-negative number`,
      };
    }
    const amountCents = Math.round(amount * 100);
    if (
      !Number.isSafeInteger(amountCents) ||
      Math.abs(amount * 100 - amountCents) > 1e-8
    ) {
      return {
        error: `${field} must have no more than 2 decimal places`,
      };
    }

    normalized[field] = amountCents / 100;
  }

  return { data: normalized };
};

const findScholarshipById = async (
  id,
  scholarshipsCollection,
  options = { projection: { postedUserEmail: 0 } },
) => {
  if (!ObjectId.isValid(id)) {
    return { statusCode: 400, message: "Invalid scholarship ID" };
  }

  const scholarship = await scholarshipsCollection.findOne({
    _id: new ObjectId(id),
  }, options);
  if (!scholarship) {
    return { statusCode: 404, message: "Scholarship not found" };
  }

  return { scholarship };
};

const deleteScholarshipIfUnreferenced = async ({
  id,
  scholarshipsCollection,
  applicationsCollection,
  reviewsCollection,
  wishlistCollection,
}) => {
  const scholarshipId = new ObjectId(id);
  const scholarship = await scholarshipsCollection.findOne({
    _id: scholarshipId,
  });
  if (!scholarship) {
    return { statusCode: 404, message: "Scholarship not found" };
  }

  const [application, review, wishlistItem] = await Promise.all([
    applicationsCollection.findOne({ scholarshipId }),
    reviewsCollection.findOne({ scholarshipId }),
    wishlistCollection.findOne({ scholarshipId }),
  ]);
  if (application || review || wishlistItem) {
    return {
      statusCode: 409,
      message:
        "Cannot delete a scholarship with applications, reviews, or wishlist entries",
    };
  }

  const result = await scholarshipsCollection.deleteOne({
    _id: scholarshipId,
  });
  if (result.deletedCount !== 1) {
    return { statusCode: 404, message: "Scholarship not found" };
  }

  return { result };
};

module.exports = {
  escapeRegex,
  createScholarshipSort,
  deleteScholarshipIfUnreferenced,
  findScholarshipById,
  normalizeScholarshipAmounts,
  parseScholarshipListQuery,
};
