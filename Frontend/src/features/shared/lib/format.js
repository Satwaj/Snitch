const formatters = new Map()

export function money(amount = 0, currency = "INR") {
  const digits = Number.isInteger(amount) ? 0 : 2
  const key = `${currency}${digits}`
  if (!formatters.has(key)) {
    formatters.set(key, new Intl.NumberFormat("en-IN", {
      style: "currency", currency, minimumFractionDigits: digits, maximumFractionDigits: digits,
    }))
  }
  return formatters.get(key).format(amount)
}

/**
 * What a product costs in a list. Sizes can have their own price, and the cart charges that one,
 * so lists show the lowest price that can actually be paid.
 */
export function priceFrom({ price, variants = [] }) {
  const amounts = variants.map((variant) => variant.price?.amount || price.amount)
  if (amounts.length === 0) return { price, isRange: false }
  const lowest = Math.min(...amounts)
  return { price: { ...price, amount: lowest }, isRange: lowest !== Math.max(...amounts) }
}

export const shortDate = (value) =>
  new Date(value).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })

export const plural = (count, one, many = `${one}s`) => `${count} ${count === 1 ? one : many}`

/** Asks the image host for the size we will actually show. */
export function imageUrl(url, width) {
  if (!url) return "/snitch_editorial_warm.webp"
  if (url.includes("ik.imagekit.io")) return `${url}${url.includes("?") ? "&" : "?"}tr=w-${width},q-80`
  if (url.includes("images.unsplash.com")) return url.replace(/([?&]w=)\d+/, `$1${width}`)
  return url
}

/** The server explains most failures itself; this covers the ones where it never answered. */
export function errorMessage(error) {
  if (error?.data?.message) return error.data.message
  if (error?.status === "FETCH_ERROR") return "Could not reach the server. Check your connection and try again."
  return "Something went wrong. Please try again."
}
