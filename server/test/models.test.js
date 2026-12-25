const test = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");
const { Application, Payment, Scholarship, User } = require("../models");

test("Mongoose models describe the four documented entities", async () => {
  const scholarshipId = new mongoose.Types.ObjectId();
  const applicationId = new mongoose.Types.ObjectId();

  await new User({
    email: "student@example.com",
    role: "provider",
  }).validate();
  await new Scholarship({
    scholarshipName: "Example scholarship",
    universityName: "Example university",
    applicationFees: 10,
  }).validate();
  await new Application({
    scholarshipId,
    userEmail: "student@example.com",
  }).validate();
  await new Payment({
    applicationId,
    scholarshipId,
    userEmail: "student@example.com",
    stripeSessionId: "cs_test_example",
    amount: 10,
    currency: "usd",
    paidAt: new Date(),
  }).validate();
});

test("Mongoose model collections match existing platform collections", () => {
  assert.equal(User.collection.collectionName, "users");
  assert.equal(Scholarship.collection.collectionName, "scholarships");
  assert.equal(Application.collection.collectionName, "applications");
  assert.equal(Payment.collection.collectionName, "payments");
});

test("Mongoose schemas reject invalid roles and negative payment amounts", async () => {
  await assert.rejects(
    new User({ email: "bad-role@example.com", role: "owner" }).validate(),
  );
  await assert.rejects(
    new Payment({
      applicationId: new mongoose.Types.ObjectId(),
      scholarshipId: new mongoose.Types.ObjectId(),
      userEmail: "student@example.com",
      stripeSessionId: "cs_test_invalid",
      amount: -1,
      currency: "usd",
      paidAt: new Date(),
    }).validate(),
  );
});
