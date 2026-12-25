const handledEvents = new Set([
  "checkout.session.completed",
  "checkout.session.async_payment_succeeded",
]);

const createStripeWebhookHandler = ({
  stripe,
  getWebhookSecret,
  isReady = () => true,
  handlePaidSession,
}) => async (req, res) => {
  const webhookSecret = getWebhookSecret();
  const signature = req.headers["stripe-signature"];
  if (!webhookSecret) {
    return res.status(503).send({ message: "Stripe webhook is not configured" });
  }
  if (!signature) {
    return res.status(400).send({ message: "Missing Stripe signature" });
  }

  let event;
  try {
    event = stripe.webhooks.constructEvent(req.body, signature, webhookSecret);
  } catch (error) {
    console.error("Stripe webhook signature verification failed:", error.message);
    return res.status(400).send({ message: "Invalid Stripe signature" });
  }

  if (!handledEvents.has(event.type)) {
    return res.send({ received: true });
  }
  if (event.data.object.payment_status !== "paid") {
    return res.send({ received: true });
  }
  if (!isReady() || !handlePaidSession) {
    return res.status(503).send({ message: "Payment processing is not ready" });
  }

  try {
    await handlePaidSession(event.data.object);
    return res.send({ received: true });
  } catch (error) {
    console.error("Stripe webhook payment processing failed:", error);
    return res.status(500).send({ message: "Webhook processing failed" });
  }
};

module.exports = { createStripeWebhookHandler };
