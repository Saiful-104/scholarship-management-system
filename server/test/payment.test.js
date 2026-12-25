const test = require("node:test");
const assert = require("node:assert/strict");
const { ObjectId } = require("mongodb");
const {
  createApplicationCheckoutSession,
  createOrReuseApplicationCheckoutSession,
  getApplicationFeeCents,
  recordPaidCheckoutSession,
} = require("../payment");

const createFixture = () => {
  const scholarshipId = new ObjectId();
  const applicationId = new ObjectId();
  const userEmail = "student@example.com";
  const application = {
    _id: applicationId,
    scholarshipId,
    userEmail,
    applicationFees: 25,
    applicationStatus: "pending",
    paymentStatus: "unpaid",
  };
  const scholarship = { _id: scholarshipId, applicationFees: 25 };
  let updateCount = 0;
  const paymentRecords = new Map();

  const scholarshipsCollection = {
    findOne: async query =>
      query._id.equals(scholarshipId) ? scholarship : null,
  };
  const applicationsCollection = {
    findOne: async query =>
      query._id.equals(applicationId) &&
      query.scholarshipId.equals(scholarshipId) &&
      query.userEmail === userEmail
        ? application
        : null,
    updateOne: async (filter, update) => {
      if (
        !filter._id.equals(applicationId) ||
        !filter.scholarshipId.equals(scholarshipId) ||
        filter.userEmail !== userEmail ||
        application.paymentStatus === "paid" ||
        application.applicationStatus !== "pending"
      ) {
        return { matchedCount: 0 };
      }
      Object.assign(application, update.$set);
      updateCount += 1;
      return { matchedCount: 1 };
    },
  };
  const session = {
    id: "cs_test_session",
    mode: "payment",
    payment_status: "paid",
    amount_total: 2500,
    currency: "usd",
    payment_intent: "pi_test_intent",
    metadata: {
      applicationId: applicationId.toString(),
      scholarshipId: scholarshipId.toString(),
      applicationFeeCents: "2500",
      userEmail,
    },
  };

  return {
    application,
    applicationsCollection,
    paymentsCollection: {
      updateOne: async (filter, update, options) => {
        assert.equal(options.upsert, true);
        const existing = paymentRecords.get(filter.stripeSessionId);
        if (!existing) {
          paymentRecords.set(filter.stripeSessionId, update.$setOnInsert);
        }
        return { matchedCount: existing ? 1 : 0, upsertedCount: existing ? 0 : 1 };
      },
      findOne: async filter => paymentRecords.get(filter.stripeSessionId) || null,
    },
    scholarshipId,
    scholarshipsCollection,
    session,
    userEmail,
    getUpdateCount: () => updateCount,
  };
};

test("records a paid session against its application", async () => {
  const fixture = createFixture();

  const result = await recordPaidCheckoutSession(fixture);

  assert.equal(result.scholarshipId, fixture.scholarshipId.toString());
  assert.equal(result.paidAmount, 25);
  assert.equal(fixture.application.paymentStatus, "paid");
  assert.equal(fixture.application.stripeSessionId, fixture.session.id);
  assert.equal(fixture.application.stripePaymentIntentId, "pi_test_intent");
  assert.equal(fixture.application.paidCurrency, "usd");
  assert.equal(fixture.getUpdateCount(), 1);
});

test("persists one payment record and backfills it on an idempotent replay", async () => {
  const fixture = createFixture();

  await recordPaidCheckoutSession(fixture);
  await recordPaidCheckoutSession(fixture);

  const payment = await fixture.paymentsCollection.findOne({
    stripeSessionId: fixture.session.id,
  });
  assert.equal(payment.amount, 25);
  assert.equal(payment.currency, "usd");
  assert.equal(payment.status, "paid");
  assert.equal(payment.applicationId.toString(), fixture.application._id.toString());
});

test("converts finite non-negative application fees to safe integer cents", () => {
  assert.equal(getApplicationFeeCents(0), 0);
  assert.equal(getApplicationFeeCents("25.50"), 2550);
  assert.equal(getApplicationFeeCents(-1), null);
  assert.equal(getApplicationFeeCents("invalid"), null);
  assert.equal(getApplicationFeeCents(Number.MAX_SAFE_INTEGER), null);
});

test("rejects a paid Stripe session that does not match the stored application fee", async () => {
  const fixture = createFixture();
  fixture.application.applicationFees = 30;

  await assert.rejects(
    recordPaidCheckoutSession(fixture),
    error => error.statusCode === 400,
  );
  assert.equal(fixture.getUpdateCount(), 0);
});

test("keeps the submitted application fee when the scholarship fee later changes", async () => {
  const fixture = createFixture();
  fixture.scholarshipsCollection.findOne = async () => ({
    _id: fixture.scholarshipId,
    applicationFees: 40,
  });

  const result = await recordPaidCheckoutSession(fixture);

  assert.equal(result.paidAmount, 25);
  assert.equal(fixture.application.applicationFees, 25);
});

test("does not record a session for a different authenticated user", async () => {
  const fixture = createFixture();

  await assert.rejects(
    recordPaidCheckoutSession({
      ...fixture,
      expectedUserEmail: "someone-else@example.com",
    }),
    error => error.statusCode === 403,
  );
  assert.equal(fixture.getUpdateCount(), 0);
});

test("rejects amounts that do not match the server-created checkout quote", async () => {
  const fixture = createFixture();
  fixture.session.amount_total = 100;

  await assert.rejects(
    recordPaidCheckoutSession(fixture),
    error => error.statusCode === 400,
  );
  assert.equal(fixture.getUpdateCount(), 0);
});

test("rejects unpaid Stripe sessions", async () => {
  const fixture = createFixture();
  fixture.session.payment_status = "unpaid";

  await assert.rejects(
    recordPaidCheckoutSession(fixture),
    error => error.statusCode === 400,
  );
  assert.equal(fixture.getUpdateCount(), 0);
});

test("treats delivery of the same paid session as idempotent", async () => {
  const fixture = createFixture();
  await recordPaidCheckoutSession(fixture);

  const replay = await recordPaidCheckoutSession(fixture);

  assert.equal(replay.alreadyRecorded, true);
  assert.equal(fixture.getUpdateCount(), 1);
});

test("uses a stable Stripe idempotency key for an application's checkout session", async () => {
  const application = { _id: new ObjectId() };
  const scholarship = {
    _id: new ObjectId(),
    scholarshipName: "Test Scholarship",
    universityName: "Example University",
    degree: "Masters",
    applicationFees: 40,
  };
  application.applicationFees = 25.5;
  const calls = [];
  const stripe = {
    checkout: {
      sessions: {
        create: async (...args) => {
          calls.push(args);
          return { id: `cs_test_${calls.length}` };
        },
      },
    },
  };
  const args = {
    stripe,
    application,
    scholarship,
    userEmail: "student@example.com",
    userId: "firebase-user-id",
    clientDomain: "https://client.example.com",
  };

  await createApplicationCheckoutSession(args);
  await createApplicationCheckoutSession(args);

  assert.equal(calls.length, 2);
  assert.equal(
    calls[0][1].idempotencyKey,
    `application-checkout-${application._id.toString()}`,
  );
  assert.equal(calls[1][1].idempotencyKey, calls[0][1].idempotencyKey);
  assert.equal(calls[0][0].line_items[0].price_data.unit_amount, 2550);
  assert.equal(calls[0][0].metadata.applicationFeeCents, "2550");
  assert.equal(calls[0][0].metadata.applicationId, application._id.toString());
  assert.equal(calls[0][0].metadata.scholarshipId, scholarship._id.toString());
  assert.equal(calls[0][0].metadata.userEmail, "student@example.com");
  assert.equal(
    calls[0][0].success_url,
    "https://client.example.com/payment-success?session_id={CHECKOUT_SESSION_ID}",
  );
});

test("reuses an existing open checkout session", async () => {
  const fixture = createFixture();
  fixture.application.stripeSessionId = "cs_existing";
  const activeSession = {
    id: "cs_existing",
    status: "open",
    payment_status: "unpaid",
    url: "https://checkout.example/session",
  };
  let createCalled = false;
  const result = await createOrReuseApplicationCheckoutSession({
    ...fixture,
    stripe: {
      checkout: {
        sessions: {
          retrieve: async id => {
            assert.equal(id, "cs_existing");
            return activeSession;
          },
          create: async () => {
            createCalled = true;
          },
        },
      },
    },
    scholarship: { _id: fixture.scholarshipId, applicationFees: 25 },
    userId: "firebase-user-id",
    clientDomain: "https://client.example.com",
  });

  assert.deepEqual(result, { session: activeSession, reused: true });
  assert.equal(createCalled, false);
});

test("creates a retry session with a new idempotency key after expiry", async () => {
  const fixture = createFixture();
  fixture.application.stripeSessionId = "cs_expired";
  const calls = [];
  const savedUpdates = [];
  fixture.applicationsCollection.updateOne = async (filter, update) => {
    savedUpdates.push({ filter, update });
    fixture.application.stripeSessionId = update.$set.stripeSessionId;
    return { matchedCount: 1 };
  };
  const retrySession = {
    id: "cs_retry",
    status: "open",
    payment_status: "unpaid",
    url: "https://checkout.example/retry",
  };
  const result = await createOrReuseApplicationCheckoutSession({
    ...fixture,
    stripe: {
      checkout: {
        sessions: {
          retrieve: async () => ({
            id: "cs_expired",
            status: "expired",
            payment_status: "unpaid",
          }),
          create: async (...args) => {
            calls.push(args);
            return retrySession;
          },
        },
      },
    },
    scholarship: {
      _id: fixture.scholarshipId,
      scholarshipName: "Test Scholarship",
      universityName: "Example University",
      degree: "Masters",
      applicationFees: 25,
    },
    userId: "firebase-user-id",
    clientDomain: "https://client.example.com",
  });

  assert.deepEqual(result, { session: retrySession, reused: false });
  assert.equal(
    calls[0][1].idempotencyKey,
    `application-checkout-${fixture.application._id.toString()}-after-cs_expired`,
  );
  assert.deepEqual(savedUpdates[0].filter, {
    _id: fixture.application._id,
    paymentStatus: { $ne: "paid" },
    applicationStatus: "pending",
    stripeSessionId: "cs_expired",
  });
  assert.deepEqual(savedUpdates[0].update, {
    $set: { stripeSessionId: "cs_retry" },
  });
});
