import { createSlice, nanoid } from "@reduxjs/toolkit"

const uiSlice = createSlice({
  name: "ui",
  initialState: { toasts: [], isCartOpen: false, quickView: null },
  reducers: {
    showToast: {
      reducer: (state, action) => {
        state.toasts = [...state.toasts.slice(-2), action.payload]
      },
      prepare: (message, type = "success") => ({ payload: { id: nanoid(), message, type } }),
    },
    dismissToast: (state, action) => {
      state.toasts = state.toasts.filter((toast) => toast.id !== action.payload)
    },
    setCartOpen: (state, action) => {
      state.isCartOpen = action.payload
    },
    // A product as shown on its card, or null to close
    setQuickView: (state, action) => {
      state.quickView = action.payload
    },
  },
})

export const { showToast, dismissToast, setCartOpen, setQuickView } = uiSlice.actions
export default uiSlice.reducer
