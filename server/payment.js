const { ObjectId } = require("mongodb");

const paymentProcessingError = (statusCode, message) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

const persistPaymentRecord = async ({
  session,
  metadata,
  applicationObjectId,
  scholarshipObjectId,
  amount,
  paymentsCollection,
}) => {
  if (!paymentsCollection) return;
  await paymentsCollection.updateOne(
    { stripeSessionId: session.id },
    {
      $setOnInsert: {
        applicationId: applicationObjectId,
        scholarshipId: scholarshipObjectId,
        userEmail: metadata.userEmail,
        userId: metadata.userId || null,
        stripeSessionId: session.id,
        stripePaymentIntentId:
          typeof session.payment_intent === "string"
            ? session.payment_intent
            : null,
        amount,
        currency: session.currency,
        status: "paid",
        paidAt: session.created
          ? new Date(session.created * 1000)
          : new Date(),
        createdAt: new Date(),
      },
    },
    { upsert: true },
  );
};

const getApplicationFeeCents = applicationFee => {
  const amount = Number(applicationFee);
  if (!Number.isFinite(amount) || amount < 0) return null;
  const amountCents = Math.round(amount * 100);
  return Number.isSafeInteger(amountCents) ? amountCents : null;
};

const createApplicationCheckoutSession = async ({
  stripe,
  application,
  scholarship,
  userEmail,
  userId,
  clientDomain,
  idempotencyKey,
}) => {
  const amountCents = getApplicationFeeCents(application.applicationFees);
  if (amountCents === null || amountCents <= 0) {
    throw paymentProcessingError(
      400,
      "A positive application fee is required for checkout",
    );
  }
  return stripe.checkout.sessions.create(
    {
      payment_method_types: ["card"],
      line_items: [
        {
          price_data: {
            currency: "usd",
            product_data: {
              name: scholarship.scholarshipName,
              description: `Application Fee for ${scholarship.degree} at ${scholarship.universityName}`,
            },
            unit_amount: amountCents,
          },
          quantity: 1,
        },
      ],
      mode: "payment",
      customer_email: userEmail,
      metadata: {
        applicationId: application._id.toString(),
        scholarshipId: scholarship._id.toString(),
        applicationFeeCents: String(amountCents),
        userId: userId || "",
        userEmail,
      },
      success_url: `${clientDomain}/payment-success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${clientDomain}/payment-cancel`,
    },
    {
      idempotencyKey:
        idempotencyKey || `application-checkout-${application._id.toString()}`,
    },
  );
};

const createOrReuseApplicationCheckoutSession = async ({
  stripe,
  application,
  scholarship,
  userEmail,
  userId,
  clientDomain,
  applicationsCollection,
  scholarshipsCollection,
}) => {
  const previousSessionId = application.stripeSessionId;
  if (previousSessionId) {
    const previousSession =
      await stripe.checkout.sessions.retrieve(previousSessionId);
    if (previousSession.status === "open" && previousSession.url) {
      return { session: previousSession, reused: true };
    }
    if (previousSession.payment_status === "paid") {
      await recordPaidCheckoutSession({
        session: previousSession,
        scholarshipsCollection,
        applicationsCollection,
        expectedUserEmail: userEmail,
      });
      return { session: previousSession, paid: true, reused: true };
    }
    if (previousSession.status !== "expired") {
      throw paymentProcessingError(
        409,
        "Checkout session is complete; verify its payment status before retrying",
      );
    }
  }

  const session = await createApplicationCheckoutSession({
    stripe,
    application,
    scholarship,
    userEmail,
    userId,
    clientDomain,
    idempotencyKey: previousSessionId
      ? `application-checkout-${application._id.toString()}-after-${previousSessionId}`
      : undefined,
  });
  const sessionFilter = {
    _id: application._id,
    paymentStatus: { $ne: "paid" },
    applicationStatus: "pending",
    ...(previousSessionId
      ? { stripeSessionId: previousSessionId }
      : { stripeSessionId: { $exists: false } }),
  };
  const savedSession = await applicationsCollection.updateOne(sessionFilter, {
    $set: { stripeSessionId: session.id },
  });
  if (savedSession.matchedCount !== 1) {
    const currentApplication = await applicationsCollection.findOne({
      _id: application._id,
    });
    if (currentApplication?.stripeSessionId !== session.id) {
      throw paymentProcessingError(
        409,
        "Application changed while creating checkout; refresh and try again",
      );
    }
  }

  return { session, reused: false };
};

const recordPaidCheckoutSession = async ({
  session,
  scholarshipsCollection,
  applicationsCollection,
  paymentsCollection,
  expectedUserEmail,
}) => {
  const metadata = session.metadata || {};
  if (
    session.mode !== "payment" ||
    typeof metadata.userEmail !== "string" ||
    !ObjectId.isValid(metadata.applicationId) ||
    !ObjectId.isValid(metadata.scholarshipId)
  ) {
    throw paymentProcessingError(400, "Stripe session metadata is invalid");
  }
  if (expectedUserEmail && metadata.userEmail !== expectedUserEmail) {
    throw paymentProcessingError(
      403,
      "This payment session does not belong to the current user",
    );
  }
  if (session.payment_status !== "paid") {
    throw paymentProcessingError(400, "Stripe session is not paid");
  }

  const scholarshipObjectId = new ObjectId(metadata.scholarshipId);
  const applicationObjectId = new ObjectId(metadata.applicationId);
  const [scholarship, application] = await Promise.all([
    scholarshipsCollection.findOne({ _id: scholarshipObjectId }),
    applicationsCollection.findOne({
      _id: applicationObjectId,
      scholarshipId: scholarshipObjectId,
      userEmail: metadata.userEmail,
    }),
  ]);
  if (!scholarship || !application) {
    throw paymentProcessingError(
      404,
      "Application for Stripe session was not found",
    );
  }

  const expectedAmount = Number(metadata.applicationFeeCents);
  const applicationAmount = getApplicationFeeCents(application.applicationFees);
  if (
    !Number.isSafeInteger(expectedAmount) ||
    expectedAmount <= 0 ||
    applicationAmount !== expectedAmount ||
    session.amount_total !== expectedAmount ||
    session.currency !== "usd"
  ) {
    throw paymentProcessingError(
      400,
      "Stripe session amount does not match the application fee",
    );
  }
  if (application.paymentStatus === "paid") {
    if (application.stripeSessionId === session.id) {
      await persistPaymentRecord({
        session,
        metadata,
        applicationObjectId,
        scholarshipObjectId,
        amount: expectedAmount / 100,
        paymentsCollection,
      });
      return {
        scholarshipId: metadata.scholarshipId,
        paidAmount: expectedAmount / 100,
        alreadyRecorded: true,
      };
    }
    throw paymentProcessingError(
      409,
      "Application has already been paid by another session",
    );
  }
  if (application.applicationStatus !== "pending") {
    throw paymentProcessingError(409, "Application is no longer payable");
  }

  const result = await applicationsCollection.updateOne(
    {
      _id: applicationObjectId,
      scholarshipId: scholarshipObjectId,
      userEmail: metadata.userEmail,
      paymentStatus: { $ne: "paid" },
      applicationStatus: "pending",
    },
    {
      $set: {
        paymentStatus: "paid",
        applicationFees: expectedAmount / 100,
        stripeSessionId: session.id,
        stripePaymentIntentId:
          typeof session.payment_intent === "string"
            ? session.payment_intent
            : null,
        paidAmount: expectedAmount / 100,
        paidCurrency: session.currency,
        paidAt: new Date(),
      },
    },
  );
  if (result.matchedCount !== 1) {
    const updatedApplication = await applicationsCollection.findOne({
      _id: applicationObjectId,
      userEmail: metadata.userEmail,
    });
    if (updatedApplication?.stripeSessionId !== session.id) {
      throw paymentProcessingError(
        409,
        "Application status changed before payment was recorded",
      );
    }
  }

  await persistPaymentRecord({
    session,
    metadata,
    applicationObjectId,
    scholarshipObjectId,
    amount: expectedAmount / 100,
    paymentsCollection,
  });

  return {
    scholarshipId: metadata.scholarshipId,
    paidAmount: expectedAmount / 100,
    alreadyRecorded: false,
  };
};

module.exports = {
  createApplicationCheckoutSession,
  createOrReuseApplicationCheckoutSession,
  getApplicationFeeCents,
  recordPaidCheckoutSession,
};
