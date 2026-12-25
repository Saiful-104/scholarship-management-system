const test = require("node:test");
const assert = require("node:assert/strict");
const { ObjectId } = require("mongodb");
const { deleteUser, updateUserRole } = require("../admin-user");

test("rejects malformed IDs and invalid roles without database writes", async () => {
  let writeCount = 0;
  const usersCollection = {
    updateOne: async () => {
      writeCount += 1;
      return { matchedCount: 1 };
    },
    findOne: async () => {
      writeCount += 1;
      return null;
    },
  };

  assert.deepEqual(
    await updateUserRole({
      id: "invalid",
      role: "admin",
      actorEmail: "admin@example.com",
      usersCollection,
    }),
    { statusCode: 400, message: "Invalid user ID" },
  );
  assert.deepEqual(
    await updateUserRole({
      id: new ObjectId().toString(),
      role: "owner",
      actorEmail: "admin@example.com",
      usersCollection,
    }),
    {
      statusCode: 400,
      message: "Role must be student, provider, moderator, or admin",
    },
  );
  assert.deepEqual(
    await deleteUser({
      id: "invalid",
      actorEmail: "admin@example.com",
      usersCollection,
    }),
    { statusCode: 400, message: "Invalid user ID" },
  );
  assert.equal(writeCount, 0);
});

test("allows assigning the provider role", async () => {
  const userId = new ObjectId();
  let updatedRole;
  const outcome = await updateUserRole({
    id: userId.toString(),
    role: "provider",
    actorEmail: "admin@example.com",
    usersCollection: {
      findOne: async () => ({
        _id: userId,
        email: "provider@example.com",
        role: "student",
      }),
      updateOne: async (_filter, update) => {
        updatedRole = update.$set.role;
        return { matchedCount: 1 };
      },
    },
  });

  assert.equal(outcome.result.matchedCount, 1);
  assert.equal(updatedRole, "provider");
});

test("reports a missing role-update target", async () => {
  const usersCollection = {
    findOne: async () => null,
    updateOne: async () => {
      assert.fail("Missing user must not be updated");
    },
  };

  assert.deepEqual(
    await updateUserRole({
      id: new ObjectId().toString(),
      role: "moderator",
      actorEmail: "admin@example.com",
      usersCollection,
    }),
    { statusCode: 404, message: "User not found" },
  );
});

test("prevents administrators from demoting their own account", async () => {
  const userId = new ObjectId();
  let updateCalled = false;
  const usersCollection = {
    findOne: async () => ({ _id: userId, email: "admin@example.com" }),
    updateOne: async () => {
      updateCalled = true;
      return { matchedCount: 1 };
    },
  };

  assert.deepEqual(
    await updateUserRole({
      id: userId.toString(),
      role: "moderator",
      actorEmail: "admin@example.com",
      usersCollection,
    }),
    {
      statusCode: 400,
      message: "You cannot remove your own administrator role",
    },
  );
  assert.equal(updateCalled, false);
});

test("allows an administrator to change another user's role", async () => {
  const userId = new ObjectId();
  let updateFilter;
  let updateData;
  const result = await updateUserRole({
    id: userId.toString(),
    role: "moderator",
    actorEmail: "admin@example.com",
    usersCollection: {
      findOne: async () => ({
        _id: userId,
        email: "student@example.com",
        role: "student",
      }),
      updateOne: async (filter, updates) => {
        updateFilter = filter;
        updateData = updates;
        return { matchedCount: 1, modifiedCount: 1 };
      },
    },
  });

  assert.deepEqual(result, {
    result: { matchedCount: 1, modifiedCount: 1 },
  });
  assert.deepEqual(updateFilter, {
    _id: userId,
    email: "student@example.com",
    role: "student",
  });
  assert.deepEqual(updateData, { $set: { role: "moderator" } });
});

test("prevents demoting the last administrator", async () => {
  const userId = new ObjectId();
  let updateCalled = false;
  const result = await updateUserRole({
    id: userId.toString(),
    role: "moderator",
    actorEmail: "other-admin@example.com",
    usersCollection: {
      findOne: async () => ({
        _id: userId,
        email: "target-admin@example.com",
        role: "admin",
      }),
      countDocuments: async filter => {
        assert.deepEqual(filter, { role: "admin" });
        return 1;
      },
      updateOne: async () => {
        updateCalled = true;
        return { matchedCount: 1 };
      },
    },
  });

  assert.deepEqual(result, {
    statusCode: 409,
    message: "The last administrator cannot be demoted",
  });
  assert.equal(updateCalled, false);
});

test("prevents deleting the current admin account", async () => {
  const userId = new ObjectId();
  let deleteCalled = false;
  const usersCollection = {
    findOne: async query => {
      assert.deepEqual(query, { _id: userId });
      return { _id: userId, email: "admin@example.com", role: "admin" };
    },
    deleteOne: async () => {
      deleteCalled = true;
      return { deletedCount: 1 };
    },
  };

  assert.deepEqual(
    await deleteUser({
      id: userId.toString(),
      actorEmail: "admin@example.com",
      usersCollection,
      applicationsCollection: { findOne: async () => null },
      reviewsCollection: { findOne: async () => null },
      wishlistCollection: { findOne: async () => null },
      scholarshipsCollection: { findOne: async () => null },
    }),
    {
      statusCode: 400,
      message: "You cannot delete your own administrator account",
    },
  );
  assert.equal(deleteCalled, false);
});

test("deletes a different user and reports a missing target", async () => {
  const userId = new ObjectId();
  let deleteFilter;
  const usersCollection = {
    findOne: async () => ({
      _id: userId,
      email: "student@example.com",
      role: "student",
    }),
    deleteOne: async filter => {
      deleteFilter = filter;
      return { deletedCount: 1 };
    },
  };
  const dependencies = {
    applicationsCollection: { findOne: async () => null },
    reviewsCollection: { findOne: async () => null },
    wishlistCollection: { findOne: async () => null },
    scholarshipsCollection: { findOne: async () => null },
  };

  const result = await deleteUser({
    id: userId.toString(),
    actorEmail: "admin@example.com",
    usersCollection,
    ...dependencies,
  });
  assert.deepEqual(result, { result: { deletedCount: 1 } });
  assert.deepEqual(deleteFilter, {
    _id: userId,
    email: "student@example.com",
    role: "student",
  });

  assert.deepEqual(
    await deleteUser({
      id: userId.toString(),
      actorEmail: "admin@example.com",
      usersCollection: { findOne: async () => null },
      ...dependencies,
    }),
    { statusCode: 404, message: "User not found" },
  );
});

test("prevents deleting the last administrator", async () => {
  const userId = new ObjectId();
  let deleteCalled = false;
  const result = await deleteUser({
    id: userId.toString(),
    actorEmail: "other-admin@example.com",
    usersCollection: {
      findOne: async () => ({
        _id: userId,
        email: "target-admin@example.com",
        role: "admin",
      }),
      countDocuments: async filter => {
        assert.deepEqual(filter, { role: "admin" });
        return 1;
      },
      deleteOne: async () => {
        deleteCalled = true;
        return { deletedCount: 1 };
      },
    },
    applicationsCollection: { findOne: async () => null },
    reviewsCollection: { findOne: async () => null },
    wishlistCollection: { findOne: async () => null },
    scholarshipsCollection: { findOne: async () => null },
  });

  assert.deepEqual(result, {
    statusCode: 409,
    message: "The last administrator cannot be deleted",
  });
  assert.equal(deleteCalled, false);
});

test("prevents deletion of a user with linked records", async () => {
  const userId = new ObjectId();
  let deleteCalled = false;
  const result = await deleteUser({
    id: userId.toString(),
    actorEmail: "admin@example.com",
    usersCollection: {
      findOne: async () => ({ _id: userId, email: "student@example.com" }),
      deleteOne: async () => {
        deleteCalled = true;
        return { deletedCount: 1 };
      },
    },
    applicationsCollection: { findOne: async () => ({ _id: new ObjectId() }) },
    reviewsCollection: { findOne: async () => null },
    wishlistCollection: { findOne: async () => null },
    scholarshipsCollection: { findOne: async () => null },
  });

  assert.deepEqual(result, {
    statusCode: 409,
    message:
      "Cannot delete a user with applications, reviews, wishlist entries, or posted scholarships",
  });
  assert.equal(deleteCalled, false);
});
