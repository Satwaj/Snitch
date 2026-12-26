// Keep in step with CATEGORIES in Backend/src/models/product.model.js
export const CATEGORIES = ["Clothing", "Footwear", "Accessories", "Beauty"]

const photo = (id) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&q=80&w=1200`

/** Editorial photos (Unsplash licence) */
export const PHOTOS = {
  hero: photo("1496747611176-843222e1e57c"),
  mirror: photo("1488161628813-04466f872be2"),
  neon: photo("1509631179647-0177331693ae"),
}

export const SORTS = {
  newest: "Newest",
  popular: "Best selling",
  rating: "Top rated",
  "price-asc": "Price: low to high",
  "price-desc": "Price: high to low",
}

export const FULFILMENT_STEPS = ["confirmed", "processing", "shipped", "out_for_delivery", "delivered"]

export const STATUS_LABELS = {
  pending: "Payment received",
  confirmed: "Confirmed",
  processing: "Being packed",
  shipped: "Shipped",
  out_for_delivery: "Out for delivery",
  delivered: "Delivered",
  cancelled: "Cancelled",
}

export const PAYMENT_LABELS = {
  pending: "To be paid on delivery",
  paid: "Paid",
  refunded: "Refund started",
  refund_pending: "Refund is being processed by our team",
}
