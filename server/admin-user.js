const { ObjectId } = require("mongodb");

const updateUserRole = async ({
  id,
  role,
  actorEmail,
  usersCollection,
}) => {
  if (!ObjectId.isValid(id)) {
    return { statusCode: 400, message: "Invalid user ID" };
  }
  if (!["student", "provider", "moderator", "admin"].includes(role)) {
    return {
      statusCode: 400,
      message: "Role must be student, provider, moderator, or admin",
    };
  }

  const userId = new ObjectId(id);
  const targetUser = await usersCollection.findOne(
    { _id: userId },
    { projection: { email: 1, role: 1 } },
  );
  if (!targetUser) {
    return { statusCode: 404, message: "User not found" };
  }
  if (targetUser.email === actorEmail && role !== "admin") {
    return {
      statusCode: 400,
      message: "You cannot remove your own administrator role",
    };
  }
  if (
    targetUser.role === "admin" &&
    role !== "admin" &&
    (await usersCollection.countDocuments({ role: "admin" })) <= 1
  ) {
    return {
      statusCode: 409,
      message: "The last administrator cannot be demoted",
    };
  }

  const result = await usersCollection.updateOne(
    { _id: userId, email: targetUser.email, role: targetUser.role },
    { $set: { role } },
  );
  if (result.matchedCount === 0) {
    return { statusCode: 404, message: "User not found" };
  }

  return { result };
};

const deleteUser = async ({
  id,
  actorEmail,
  usersCollection,
  applicationsCollection,
  reviewsCollection,
  wishlistCollection,
  scholarshipsCollection,
}) => {
  if (!ObjectId.isValid(id)) {
    return { statusCode: 400, message: "Invalid user ID" };
  }

  const userId = new ObjectId(id);
  const targetUser = await usersCollection.findOne(
    { _id: userId },
    { projection: { email: 1, role: 1 } },
  );
  if (!targetUser) {
    return { statusCode: 404, message: "User not found" };
  }
  if (targetUser.email === actorEmail) {
    return {
      statusCode: 400,
      message: "You cannot delete your own administrator account",
    };
  }
  if (
    targetUser.role === "admin" &&
    (await usersCollection.countDocuments({ role: "admin" })) <= 1
  ) {
    return {
      statusCode: 409,
      message: "The last administrator cannot be deleted",
    };
  }

  const [application, review, wishlistItem, scholarship] = await Promise.all([
    applicationsCollection.findOne({ userEmail: targetUser.email }),
    reviewsCollection.findOne({ userEmail: targetUser.email }),
    wishlistCollection.findOne({ userEmail: targetUser.email }),
    scholarshipsCollection.findOne({ postedUserEmail: targetUser.email }),
  ]);
  if (application || review || wishlistItem || scholarship) {
    return {
      statusCode: 409,
      message:
        "Cannot delete a user with applications, reviews, wishlist entries, or posted scholarships",
    };
  }

  const result = await usersCollection.deleteOne({
    _id: userId,
    email: targetUser.email,
    role: targetUser.role,
  });
  if (result.deletedCount === 0) {
    return { statusCode: 404, message: "User not found" };
  }

  return { result };
};

module.exports = { deleteUser, updateUserRole };
