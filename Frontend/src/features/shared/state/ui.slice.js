import { createSlice, nanoid } from "@reduxjs/toolkit"

const uiSlice = createSlice({
  name: "ui",
  initialState: { toasts: [], isCartOpen: false },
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
  },
})

export const { showToast, dismissToast, setCartOpen } = uiSlice.actions
export default uiSlice.reducer
