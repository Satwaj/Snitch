const SCRIPT = "https://checkout.razorpay.com/v1/checkout.js"
let loading

/** Fetched only when someone pays, instead of on every visit to the cart. */
export function loadRazorpay() {
  if (window.Razorpay) return Promise.resolve(window.Razorpay)

  loading ??= new Promise((resolve, reject) => {
    const script = document.createElement("script")
    script.src = SCRIPT
    script.onload = () => resolve(window.Razorpay)
    script.onerror = () => {
      loading = undefined
      script.remove()
      reject(new Error("The payment window could not load. Turn off any ad blocker and try again."))
    }
    document.head.append(script)
  })
  return loading
}

/**
 * Opens the payment window and waits for it.
 * Resolves with `response` when paid, or with `failure` (which may be empty) when closed without paying.
 */
export function openRazorpay(Razorpay, { razorpay, order, user, phone }) {
  return new Promise((resolve) => {
    let failure
    const checkout = new Razorpay({
      key: razorpay.key,
      order_id: razorpay.orderId,
      amount: razorpay.amount,
      currency: razorpay.currency,
      name: "Snitch",
      description: `Order ${order.orderNumber}`,
      prefill: { name: user.fullname, email: user.email, contact: phone },
      theme: { color: "#14181a" },
      handler: (response) => resolve({ response }),
      modal: { ondismiss: () => resolve({ failure }) },
    })
    // The window stays open after a declined card so the customer can try another one
    checkout.on("payment.failed", ({ error }) => { failure = error?.description })
    checkout.open()
  })
}
