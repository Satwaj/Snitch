// Keep in step with CATEGORIES in Backend/src/models/product.model.js
export const CATEGORIES = ["Streetwear", "Essentials", "Outerwear", "Footwear", "Accessories"]

const photo = (id) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&q=80&w=1200`

/** Editorial photos (Unsplash licence). `focus` keeps the subject in view when a panel is narrow. */
export const CATEGORY_PHOTOS = {
  Streetwear: { src: photo("1515886657613-9f3515b0c78f"), focus: "50% 8%" },
  Essentials: { src: photo("1552374196-1ab2a1c593e8"), focus: "50% 25%" },
  Outerwear: { src: photo("1487222477894-8943e31ef7b2"), focus: "50% 25%" },
  Footwear: { src: photo("1543163521-1bf539c55dd2"), focus: "50% 60%" },
  Accessories: { src: photo("1507680434567-5739c80be1ac"), focus: "50% 45%" },
}

export const PHOTOS = {
  mirror: photo("1488161628813-04466f872be2"),
  neon: photo("1509631179647-0177331693ae"),
  coat: photo("1539109136881-3be0616acf4b"),
  rail: photo("1558769132-cb1aea458c5e"),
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
