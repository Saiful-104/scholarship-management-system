const test = require("node:test");
const assert = require("node:assert/strict");
const { ObjectId } = require("mongodb");
const { addWishlistItemOnce } = require("../wishlist");

test("inserts a wishlist item once", async () => {
  const item = {
    userEmail: "student@example.com",
    scholarshipId: new ObjectId(),
  };
  const insertResult = { insertedId: new ObjectId() };
  const result = await addWishlistItemOnce({
    item,
    wishlistCollection: {
      insertOne: async document => {
        assert.equal(document, item);
        return insertResult;
      },
    },
  });

  assert.deepEqual(result, { result: insertResult, created: true });
});

test("recognizes a duplicate wishlist item from the unique index", async () => {
  const item = {
    userEmail: "student@example.com",
    scholarshipId: new ObjectId(),
  };
  const existingItem = { ...item, _id: new ObjectId() };
  const result = await addWishlistItemOnce({
    item,
    wishlistCollection: {
      insertOne: async () => {
        const duplicateError = new Error("Duplicate wishlist item");
        duplicateError.code = 11000;
        duplicateError.keyPattern = { userEmail: 1, scholarshipId: 1 };
        throw duplicateError;
      },
      findOne: async filter => {
        assert.deepEqual(filter, {
          userEmail: item.userEmail,
          scholarshipId: item.scholarshipId,
        });
        return existingItem;
      },
    },
  });

  assert.deepEqual(result, { existingItem, created: false });
});

test("does not hide unrelated wishlist insertion failures", async () => {
  const failure = new Error("Database unavailable");
  await assert.rejects(
    addWishlistItemOnce({
      item: {},
      wishlistCollection: {
        insertOne: async () => {
          throw failure;
        },
      },
    }),
    failure,
  );
});
