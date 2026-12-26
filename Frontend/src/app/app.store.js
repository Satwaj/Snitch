import { configureStore } from "@reduxjs/toolkit";
import { api } from "./api"
import uiReducer from "../features/shared/state/ui.slice"
import guestCartReducer, { GUEST_CART_KEY } from "../features/cart/state/cart.slice"
import { writeStored } from "../features/shared/lib/storage"

export const store = configureStore({
  reducer: {
    [api.reducerPath]: api.reducer,
    ui: uiReducer,
    guestCart: guestCartReducer,
  },
  middleware: (getDefault) => getDefault().concat(api.middleware),
})

let savedCart = store.getState().guestCart
store.subscribe(() => {
  const { guestCart } = store.getState()
  if (guestCart === savedCart) return
  savedCart = guestCart
  writeStored(GUEST_CART_KEY, guestCart)
})
