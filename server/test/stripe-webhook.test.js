const test = require("node:test");
const assert = require("node:assert/strict");
const { createStripeWebhookHandler } = require("../stripe-webhook");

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

const createRequest = (signature = "test-signature") => ({
  body: Buffer.from("{}"),
  headers: signature ? { "stripe-signature": signature } : {},
});

test("requires a configured webhook signing secret", async () => {
  const response = createResponse();
  const handler = createStripeWebhookHandler({
    stripe: { webhooks: { constructEvent: () => assert.fail() } },
    getWebhookSecret: () => "",
  });

  await handler(createRequest(), response);

  assert.equal(response.statusCode, 503);
});

test("rejects a missing webhook signature", async () => {
  const response = createResponse();
  const handler = createStripeWebhookHandler({
    stripe: { webhooks: { constructEvent: () => assert.fail() } },
    getWebhookSecret: () => "whsec_test",
  });

  await handler(createRequest(""), response);

  assert.equal(response.statusCode, 400);
});

test("rejects invalid webhook signatures", async () => {
  const response = createResponse();
  const handler = createStripeWebhookHandler({
    stripe: {
      webhooks: {
        constructEvent: () => {
          throw new Error("signature mismatch");
        },
      },
    },
    getWebhookSecret: () => "whsec_test",
  });

  await handler(createRequest(), response);

  assert.equal(response.statusCode, 400);
  assert.equal(response.body.message, "Invalid Stripe signature");
});

test("forwards a signed paid checkout event to idempotent payment processing", async () => {
  const response = createResponse();
  const session = { id: "cs_test_123", payment_status: "paid" };
  let processedSession;
  const handler = createStripeWebhookHandler({
    stripe: {
      webhooks: {
        constructEvent: (body, signature, secret) => {
          assert.ok(Buffer.isBuffer(body));
          assert.equal(signature, "test-signature");
          assert.equal(secret, "whsec_test");
          return {
            type: "checkout.session.completed",
            data: { object: session },
          };
        },
      },
    },
    getWebhookSecret: () => "whsec_test",
    handlePaidSession: async value => {
      processedSession = value;
    },
  });

  await handler(createRequest(), response);

  assert.equal(response.statusCode, 200);
  assert.deepEqual(processedSession, session);
});

test("ignores unpaid checkout sessions without recording them", async () => {
  const response = createResponse();
  let called = false;
  const handler = createStripeWebhookHandler({
    stripe: {
      webhooks: {
        constructEvent: () => ({
          type: "checkout.session.completed",
          data: { object: { payment_status: "unpaid" } },
        }),
      },
    },
    getWebhookSecret: () => "whsec_test",
    handlePaidSession: async () => {
      called = true;
    },
  });

  await handler(createRequest(), response);

  assert.equal(response.statusCode, 200);
  assert.equal(called, false);
});
