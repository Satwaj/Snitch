import Razorpay from "razorpay"
import { validatePaymentVerification, validateWebhookSignature } from "razorpay/dist/utils/razorpay-utils.js"
import { config } from "../config/config.js"
import { toMinorUnits } from "../utils/money.js"

const razorpay = new Razorpay({
    key_id: config.RAZORPAY_KEY_ID,
    key_secret: config.RAZORPAY_KEY_SECRET
})

// An object rather than loose functions so tests can replace the calls that reach Razorpay
export const paymentService = {
    createOrder: ({ amount, currency, receipt }) => razorpay.orders.create({
        amount: toMinorUnits(amount, currency),
        currency,
        receipt,
        // Without this, accounts set to manual capture authorise the card and then refund it days later
        payment_capture: true
    }),

    refund: (paymentId, { amount, currency }) => razorpay.payments.refund(paymentId, {
        amount: toMinorUnits(amount, currency)
    }),

    isSignatureValid: ({ orderId, paymentId, signature }) => validatePaymentVerification(
        { order_id: orderId, payment_id: paymentId },
        signature,
        config.RAZORPAY_KEY_SECRET
    ),

    isWebhookValid: (rawBody, signature) => validateWebhookSignature(
        rawBody.toString(),
        signature,
        config.RAZORPAY_WEBHOOK_SECRET
    )
}
