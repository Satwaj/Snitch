const ZERO_DECIMAL_CURRENCIES = new Set([ "JPY" ])

/** Rounds away floating point noise (1999.99 * 3 = 5999.969999999999). */
export const roundMoney = (amount) => Math.round((amount + Number.EPSILON) * 100) / 100

/**
 * Razorpay only accepts whole numbers in the smallest unit.
 * A plain `amount * 100` turns 19.99 into 1998.9999999999998 and the order is rejected.
 */
export const toMinorUnits = (amount, currency = "INR") =>
    Math.round(amount * (ZERO_DECIMAL_CURRENCIES.has(currency) ? 1 : 100))
