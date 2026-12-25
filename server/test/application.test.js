const test = require("node:test");
const assert = require("node:assert/strict");
const {
  deletePendingUnpaidApplication,
  findCompletedPaidApplication,
  insertApplicationOnce,
  rejectApplication,
  updateApplicationFeedback,
  updatePaidApplicationStatus,
  updatePendingApplication,
  validateApplicationUpdates,
} = require("../application");
const { ObjectId } = require("mongodb");

test("review eligibility requires a completed, paid application from the student", async () => {
  const scholarshipId = new ObjectId();
  const expectedApplication = { _id: new ObjectId() };
  let filter;
  const application = await findCompletedPaidApplication({
    scholarshipId,
    userEmail: "student@example.com",
    applicationsCollection: {
      findOne: async query => {
        filter = query;
        return expectedApplication;
      },
    },
  });

  assert.equal(application, expectedApplication);
  assert.deepEqual(filter, {
    scholarshipId,
    userEmail: "student@example.com",
    applicationStatus: "completed",
    paymentStatus: "paid",
  });
});

test("inserts an application once and returns the inserted document", async () => {
  const insertedId = new ObjectId();
  const application = {
    scholarshipId: new ObjectId(),
    userEmail: "student@example.com",
    paymentStatus: "unpaid",
  };
  const result = await insertApplicationOnce({
    application,
    applicationsCollection: {
      insertOne: async document => {
        assert.equal(document, application);
        return { insertedId };
      },
    },
  });

  assert.deepEqual(result, {
    application: { ...application, _id: insertedId },
    created: true,
  });
});

test("returns an existing application after a concurrent unique-index conflict", async () => {
  const application = {
    scholarshipId: new ObjectId(),
    userEmail: "student@example.com",
  };
  const existingApplication = { ...application, _id: new ObjectId() };
  const result = await insertApplicationOnce({
    application,
    applicationsCollection: {
      insertOne: async () => {
        const duplicateError = new Error("Duplicate application");
        duplicateError.code = 11000;
        duplicateError.keyPattern = { scholarshipId: 1, userEmail: 1 };
        throw duplicateError;
      },
      findOne: async filter => {
        assert.deepEqual(filter, {
          scholarshipId: application.scholarshipId,
          userEmail: application.userEmail,
        });
        return existingApplication;
      },
    },
  });

  assert.deepEqual(result, {
    application: existingApplication,
    created: false,
  });
});

test("does not hide unrelated database insertion failures", async () => {
  const failure = new Error("Database unavailable");
  await assert.rejects(
    insertApplicationOnce({
      application: {},
      applicationsCollection: {
        insertOne: async () => {
          throw failure;
        },
      },
    }),
    failure,
  );
});

test("accepts editable application text fields and empty values", () => {
  assert.deepEqual(
    validateApplicationUpdates({
      contactNumber: "",
      address: "12 Campus Road",
      additionalInfo: "Please contact me by email.",
      updatedAt: "client-provided timestamp",
      applicationStatus: "completed",
    }),
    {
      data: {
        contactNumber: "",
        address: "12 Campus Road",
        additionalInfo: "Please contact me by email.",
      },
    },
  );
});

test("rejects invalid application update payloads", () => {
  assert.deepEqual(validateApplicationUpdates(null), {
    error: "Application updates must be an object",
  });
  assert.deepEqual(validateApplicationUpdates({ applicationStatus: "paid" }), {
    error: "At least one editable application field is required",
  });
  assert.deepEqual(validateApplicationUpdates({ address: 12 }), {
    error: "address must be text",
  });
  assert.deepEqual(validateApplicationUpdates({ additionalInfo: "x".repeat(2001) }), {
    error: "additionalInfo must be no longer than 2000 characters",
  });
});

test("deletes only the authenticated user's still-pending unpaid application", async () => {
  const id = new ObjectId();
  let deleteFilter;
  const result = await deletePendingUnpaidApplication({
    id: id.toString(),
    userEmail: "student@example.com",
    applicationsCollection: {
      deleteOne: async filter => {
        deleteFilter = filter;
        return { deletedCount: 1 };
      },
    },
  });

  assert.deepEqual(result, { result: { deletedCount: 1 } });
  assert.deepEqual(deleteFilter, {
    _id: id,
    userEmail: "student@example.com",
    applicationStatus: "pending",
    paymentStatus: { $ne: "paid" },
  });
});

test("does not delete an application if its state changed before deletion", async () => {
  const result = await deletePendingUnpaidApplication({
    id: new ObjectId().toString(),
    userEmail: "student@example.com",
    applicationsCollection: {
      deleteOne: async () => ({ deletedCount: 0 }),
    },
  });

  assert.deepEqual(result, {
    statusCode: 409,
    message: "Application status changed; refresh before trying again",
  });
});

test("updates moderator feedback and reports a missing application", async () => {
  const id = new ObjectId();
  let update;
  const success = await updateApplicationFeedback({
    id: id.toString(),
    feedback: "",
    applicationsCollection: {
      updateOne: async (filter, changes) => {
        update = { filter, changes };
        return { matchedCount: 1, modifiedCount: 1 };
      },
    },
  });

  assert.deepEqual(success.result, { matchedCount: 1, modifiedCount: 1 });
  assert.deepEqual(update.filter, { _id: id });
  assert.equal(update.changes.$set.feedback, "");
  assert.ok(update.changes.$set.updatedAt instanceof Date);

  assert.deepEqual(
    await updateApplicationFeedback({
      id: id.toString(),
      feedback: "x".repeat(2001),
      applicationsCollection: {
        updateOne: async () => {
          assert.fail("Invalid feedback must not update the database");
        },
      },
    }),
    {
      statusCode: 400,
      message: "Feedback must be text no longer than 2000 characters",
    },
  );

  assert.deepEqual(
    await updateApplicationFeedback({
      id: id.toString(),
      feedback: "Good progress",
      applicationsCollection: {
        updateOne: async () => ({ matchedCount: 0, modifiedCount: 0 }),
      },
    }),
    { statusCode: 404, message: "Application not found" },
  );
});

test("allows moderators to process only paid applications", async () => {
  const id = new ObjectId();
  let updateFilter;
  let updateDocument;
  const result = await updatePaidApplicationStatus({
    id: id.toString(),
    applicationStatus: "processing",
    applicationsCollection: {
      updateOne: async (filter, update) => {
        updateFilter = filter;
        updateDocument = update;
        return { matchedCount: 1, modifiedCount: 1 };
      },
    },
  });

  assert.equal(result.result.matchedCount, 1);
  assert.deepEqual(updateFilter, {
    _id: id,
    paymentStatus: "paid",
    applicationStatus: { $in: ["pending", "processing"] },
  });
  assert.equal(updateDocument.$set.applicationStatus, "processing");
  assert.ok(updateDocument.$set.updatedAt instanceof Date);
});

test("prevents unpaid applications from entering processing or completed status", async () => {
  const id = new ObjectId();
  let updateFilter;
  const result = await updatePaidApplicationStatus({
    id: id.toString(),
    applicationStatus: "processing",
    applicationsCollection: {
      updateOne: async filter => {
        updateFilter = filter;
        return { matchedCount: 0, modifiedCount: 0 };
      },
      findOne: async () => ({
        _id: id,
        paymentStatus: "unpaid",
      }),
    },
  });

  assert.deepEqual(updateFilter, {
    _id: id,
    paymentStatus: "paid",
    applicationStatus: { $in: ["pending", "processing"] },
  });
  assert.deepEqual(result, {
    statusCode: 409,
    message: "Only paid applications can be processed or completed",
  });
});

test("does not reopen completed or rejected applications", async () => {
  for (const applicationStatus of ["completed", "rejected"]) {
    const id = new ObjectId();
    let updateFilter;
    const result = await updatePaidApplicationStatus({
      id: id.toString(),
      applicationStatus: "processing",
      applicationsCollection: {
        updateOne: async filter => {
          updateFilter = filter;
          return { matchedCount: 0 };
        },
        findOne: async () => ({
          _id: id,
          paymentStatus: "paid",
          applicationStatus,
        }),
      },
    });

    assert.deepEqual(updateFilter, {
      _id: id,
      paymentStatus: "paid",
      applicationStatus: { $in: ["pending", "processing"] },
    });
    assert.deepEqual(result, {
      statusCode: 409,
      message: "Completed or rejected applications cannot be reopened",
    });
  }
});

test("reports a missing application when moderator status update matches none", async () => {
  const result = await updatePaidApplicationStatus({
    id: new ObjectId().toString(),
    applicationStatus: "completed",
    applicationsCollection: {
      updateOne: async () => ({ matchedCount: 0 }),
      findOne: async () => null,
    },
  });

  assert.deepEqual(result, {
    statusCode: 404,
    message: "Application not found",
  });
});

test("updates only the owning student's still-pending application", async () => {
  const id = new ObjectId();
  let updateFilter;
  let updateDocument;
  const updates = { address: "New address" };
  const result = await updatePendingApplication({
    id: id.toString(),
    userEmail: "student@example.com",
    updates,
    applicationsCollection: {
      updateOne: async (filter, update) => {
        updateFilter = filter;
        updateDocument = update;
        return { matchedCount: 1, modifiedCount: 1 };
      },
    },
  });

  assert.deepEqual(result, {
    result: { matchedCount: 1, modifiedCount: 1 },
  });
  assert.deepEqual(updateFilter, {
    _id: id,
    userEmail: "student@example.com",
    applicationStatus: "pending",
    paymentStatus: { $ne: "paid" },
  });
  assert.deepEqual(updateDocument, { $set: updates });
});

test("rejects an application edit if it was paid or stopped being pending", async () => {
  const id = new ObjectId();
  let updateFilter;
  const result = await updatePendingApplication({
    id: id.toString(),
    userEmail: "student@example.com",
    updates: { address: "New address" },
    applicationsCollection: {
      updateOne: async filter => {
        updateFilter = filter;
        return { matchedCount: 0, modifiedCount: 0 };
      },
    },
  });

  assert.deepEqual(updateFilter, {
    _id: id,
    userEmail: "student@example.com",
    applicationStatus: "pending",
    paymentStatus: { $ne: "paid" },
  });
  assert.deepEqual(result, {
    statusCode: 409,
    message: "Application status changed; refresh before trying again",
  });
});

test("moderator rejection reports a missing application instead of succeeding", async () => {
  const id = new ObjectId();
  let update;
  let lookup;
  const result = await rejectApplication({
    id: id.toString(),
    applicationsCollection: {
      updateOne: async (filter, changes) => {
        update = { filter, changes };
        return { matchedCount: 1, modifiedCount: 1 };
      },
      findOne: async () => {
        lookup = true;
        return null;
      },
    },
  });

  assert.equal(result.result.matchedCount, 1);
  assert.deepEqual(update.filter, {
    _id: id,
    paymentStatus: "paid",
    applicationStatus: { $in: ["pending", "processing"] },
  });
  assert.equal(update.changes.$set.applicationStatus, "rejected");
  assert.ok(update.changes.$set.updatedAt instanceof Date);
  assert.equal(lookup, undefined);

  assert.deepEqual(
    await rejectApplication({
      id: id.toString(),
      applicationsCollection: {
        updateOne: async () => ({ matchedCount: 0, modifiedCount: 0 }),
        findOne: async () => null,
      },
    }),
    { statusCode: 404, message: "Application not found" },
  );
});

test("prevents moderators from rejecting unpaid applications", async () => {
  const id = new ObjectId();
  const result = await rejectApplication({
    id: id.toString(),
    applicationsCollection: {
      updateOne: async () => ({ matchedCount: 0 }),
      findOne: async () => ({
        _id: id,
        paymentStatus: "unpaid",
        applicationStatus: "pending",
      }),
    },
  });

  assert.deepEqual(result, {
    statusCode: 409,
    message: "Only paid applications can be rejected",
  });
});

test("prevents rejection from changing completed or already rejected applications", async () => {
  for (const applicationStatus of ["completed", "rejected"]) {
    const id = new ObjectId();
    const result = await rejectApplication({
      id: id.toString(),
      applicationsCollection: {
        updateOne: async () => ({ matchedCount: 0 }),
        findOne: async () => ({
          _id: id,
          paymentStatus: "paid",
          applicationStatus,
        }),
      },
    });

    assert.deepEqual(result, {
      statusCode: 409,
      message: "Completed or rejected applications cannot be changed",
    });
  }
});
