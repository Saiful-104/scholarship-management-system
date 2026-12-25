const test = require("node:test");
const assert = require("node:assert/strict");
const {
  createRoleVerifier,
  findAuthenticatedUserRole,
} = require("../authorization");

const createResponse = () => ({
  statusCode: 200,
  body: null,
  status(code) {
    this.statusCode = code;
    return this;
  },
  send(body) {
    this.body = body;
    return this;
  },
});

test("allows the expected role to proceed", async () => {
  let nextCalled = false;
  const response = createResponse();
  const middleware = createRoleVerifier("moderator", {
    findOne: async query => {
      assert.deepEqual(query, { email: "mod@example.com" });
      return { role: "moderator" };
    },
  });

  await middleware(
    { tokenEmail: "mod@example.com" },
    response,
    () => {
      nextCalled = true;
    },
  );

  assert.equal(nextCalled, true);
  assert.equal(response.statusCode, 200);
});

test("preserves role-denial status and message", async () => {
  const response = createResponse();
  const middleware = createRoleVerifier(
    "student",
    { findOne: async () => ({ role: "admin" }) },
    "Only students can make payments",
  );

  await middleware({ tokenEmail: "admin@example.com" }, response, () => {
    assert.fail("Unauthorized role must not proceed");
  });

  assert.equal(response.statusCode, 403);
  assert.deepEqual(response.body, {
    success: false,
    message: "Only students can make payments",
  });
});

test("returns a consistent server error when role lookup fails", async () => {
  const response = createResponse();
  const middleware = createRoleVerifier("admin", {
    findOne: async () => {
      throw new Error("database unavailable");
    },
  });

  await middleware({ tokenEmail: "admin@example.com" }, response, () => {
    assert.fail("Failed role lookup must not proceed");
  });

  assert.equal(response.statusCode, 500);
  assert.deepEqual(response.body, {
    success: false,
    message: "Unable to verify user role",
  });
});

test("authenticated user-role endpoint returns a student fallback for missing records", async () => {
  let query;
  const role = await findAuthenticatedUserRole("student@example.com", {
    findOne: async lookup => {
      query = lookup;
      return null;
    },
  });
  assert.deepEqual(query, { email: "student@example.com" });
  assert.equal(role, "student");
});
