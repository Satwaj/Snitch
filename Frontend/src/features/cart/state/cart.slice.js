import { createSlice } from "@reduxjs/toolkit"
import { readStored } from "../../shared/lib/storage"

export const GUEST_CART_KEY = "snitch_guest_cart"
const MAX_QUANTITY = 20

const isLine = (line) => line?.productId && line?.variantId && line?.quantity > 0
const stored = readStored(GUEST_CART_KEY, [])

/**
 * Cart of a visitor who has not signed in: only ids and quantities, prices come from the server.
 * A signed-in customer's cart lives in the API cache instead (see services/cart.api.js).
 */
const cartSlice = createSlice({
  name: "guestCart",
  initialState: Array.isArray(stored) ? stored.filter(isLine) : [],
  reducers: {
    changeGuestLine: (state, action) => {
      const { productId, variantId, by } = action.payload
      const line = state.find((item) => item.variantId === variantId)
      if (line) line.quantity = Math.max(1, Math.min(line.quantity + by, MAX_QUANTITY))
      else state.push({ productId, variantId, quantity: Math.min(by, MAX_QUANTITY) })
    },
    removeGuestLine: (state, action) => state.filter((item) => item.variantId !== action.payload.variantId),
    setGuestCart: (_state, action) => action.payload,
  },
})

export const { changeGuestLine, removeGuestLine, setGuestCart } = cartSlice.actions
export default cartSlice.reducer
