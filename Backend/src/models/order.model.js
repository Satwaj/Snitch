import mongoose from "mongoose"
import priceSchema from "./price.schema.js"

/** Fulfilment moves forward through these, one or more steps at a time. */
export const FULFILMENT_STEPS = [ "confirmed", "processing", "shipped", "out_for_delivery", "delivered" ]

/** `pending` = waiting for online payment. These orders are not shown to customers or sellers. */
export const ORDER_STATUSES = [ "pending", ...FULFILMENT_STEPS, "cancelled" ]

const status = { type: String, enum: ORDER_STATUSES, default: "pending" }

const orderSchema = new mongoose.Schema({
    orderNumber: { type: String, required: true, unique: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    email: { type: String, required: true },

    // Snapshots: an order must not change when the product is later edited or deleted
    items: [
        {
            product: { type: mongoose.Schema.Types.ObjectId, ref: "product", required: true },
            variant: { type: mongoose.Schema.Types.ObjectId, required: true },
            seller: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
            title: String,
            image: String,
            attributes: { type: Map, of: String },
            quantity: { type: Number, required: true },
            price: { type: priceSchema, required: true },
            // Each seller ships their own items, so progress is tracked per item
            status,
            carrier: String,
            trackingNumber: String
        }
    ],

    address: {
        fullname: String,
        phone: String,
        line1: String,
        line2: String,
        city: String,
        state: String,
        postalCode: String,
        country: String
    },

    currency: { type: String, required: true },
    subtotal: { type: Number, required: true },
    discount: { type: Number, default: 0 },
    shipping: { type: Number, default: 0 },
    total: { type: Number, required: true },
    couponCode: String,

    payment: {
        method: { type: String, enum: [ "razorpay", "cod" ], required: true },
        status: { type: String, enum: [ "pending", "paid", "refund_pending", "refunded" ], default: "pending" },
        razorpayOrderId: String,
        razorpayPaymentId: String,
        paidAt: Date
    },

    // The least advanced status among the items
    status,
    statusHistory: [ { _id: false, status: String, at: { type: Date, default: Date.now } } ],
    cancelReason: String
}, { timestamps: true })

// Two people changing one order at once must not overwrite each other
orderSchema.set("optimisticConcurrency", true)

orderSchema.index({ user: 1, createdAt: -1 })
orderSchema.index({ "items.seller": 1, createdAt: -1 })
orderSchema.index({ "payment.razorpayOrderId": 1 }, { unique: true, sparse: true })

const orderModel = mongoose.model("order", orderSchema)

export default orderModel
