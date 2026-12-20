import crypto from "node:crypto";
import Razorpay from "razorpay";
import type { FastifyInstance } from "fastify";
import { getBookingByProvider, recordPayment, updateBooking, updateBookingByProvider } from "./repositories";

const keyId = process.env.RAZORPAY_KEY_ID ?? "";
const keySecret = process.env.RAZORPAY_KEY_SECRET ?? "";
const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET ?? "";

function client() {
  if (!keyId || !keySecret) throw new Error("Razorpay is not configured on the server.");
  return new Razorpay({ key_id: keyId, key_secret: keySecret });
}

export function inrToPaise(amount: number) {
  const paise = Math.round(amount * 100);
  if (!Number.isSafeInteger(paise) || paise < 100) throw new Error("Razorpay amount must be at least ₹1.");
  return paise;
}

export async function createRazorpayOrder(input: { amountInPaise: number; receipt: string; notes: Record<string, string> }) {
  return client().orders.create({ amount: input.amountInPaise, currency: "INR", receipt: input.receipt.slice(0, 40), notes: input.notes, payment_capture: true });
}

export function verifyRazorpayPaymentSignature(orderId: string, paymentId: string, signature: string, secret = keySecret) {
  if (!secret) return false;
  const expected = crypto.createHmac("sha256", secret).update(`${orderId}|${paymentId}`).digest("hex");
  if (expected.length !== signature.length) return false;
  return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(signature));
}

export async function fetchPayment(paymentId: string) { return client().payments.fetch(paymentId); }
export async function fetchOrder(orderId: string) { return client().orders.fetch(orderId); }

export async function createRazorpayRefund(paymentId: string, amountInPaise: number, notes: Record<string, string>) {
  return client().payments.refund(paymentId, { amount: amountInPaise, speed: "normal", notes });
}

function verifyWebhookSignature(rawBody: string, signature: string) {
  if (!webhookSecret || !signature) return false;
  const expected = crypto.createHmac("sha256", webhookSecret).update(rawBody).digest("hex");
  if (expected.length !== signature.length) return false;
  return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(signature));
}

export function registerRazorpayWebhook(app: FastifyInstance) {
  const handler = async (req: import("fastify").FastifyRequest, res: import("fastify").FastifyReply) => {
    const rawBody = (req as typeof req & { rawBody?: Buffer }).rawBody;
    if (!rawBody) return res.code(400).send({ error: "Raw webhook body unavailable" });
    const rawText = rawBody.toString("utf8");
    const signature = req.headers["x-razorpay-signature"] ?? "";
    if (typeof signature !== "string" || !verifyWebhookSignature(rawText, signature)) return res.code(400).send({ error: "Invalid Razorpay webhook signature" });
    let event: { event?: string; payload?: { payment?: { entity?: { id?: string; order_id?: string; amount?: number } }; refund?: { entity?: { id?: string; payment_id?: string; status?: string } } } };
    try { event = JSON.parse(rawText); } catch { return res.code(400).send({ error: "Invalid webhook JSON" }); }
    const payment = event.payload?.payment?.entity;
    const refund = event.payload?.refund?.entity;
    try {
      if ((event.event === "payment.captured" || event.event === "order.paid") && payment?.id) {
        const booking = await getBookingByProvider("providerPaymentId", payment.id) ?? (payment.order_id ? await getBookingByProvider("providerOrderId", payment.order_id) : null);
        if (!booking || !payment.amount || booking.amountInPaise !== payment.amount) throw new Error("Webhook payment did not match a booking amount");
        const updated = await updateBooking(booking.id!, { providerPaymentId: payment.id, paymentStatus: "Paid", status: "Confirmed" });
        if (updated?.id) await recordPayment(updated.id, "razorpay", payment.id, payment.amount, "Paid");
      }
      if (event.event === "payment.failed" && payment?.id) await updateBookingByProvider("providerPaymentId", payment.id, { paymentStatus: "Pending" });
      if (event.event === "refund.created" && refund?.id) {
        const updated = await updateBookingByProvider("providerRefundId", refund.id, { refundStatus: "Processing" });
        if (!updated && refund.payment_id) await updateBookingByProvider("providerPaymentId", refund.payment_id, { providerRefundId: refund.id, refundStatus: "Processing" });
      }
      if (event.event === "refund.processed" && refund?.id) await updateBookingByProvider("providerRefundId", refund.id, { refundStatus: "Refunded" });
      if (event.event === "refund.failed" && refund?.id) await updateBookingByProvider("providerRefundId", refund.id, { refundStatus: "Requested" });
    } catch (error) {
      console.error("[Razorpay webhook] Failed to update booking:", error);
      return res.code(500).send({ error: "Webhook processing failed" });
    }
    return res.send({ received: true });
  };
  app.post("/api/razorpay/webhook", { config: { rawBody: true } }, handler);
  app.post("/api/payments/razorpay/webhook", { config: { rawBody: true } }, handler);
}
