import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react"

/** Shared cache for all server data. Each feature adds its own endpoints in services/. */
export const api = createApi({
  baseQuery: fetchBaseQuery({
    baseUrl: `${import.meta.env.VITE_API_URL || ""}/api`,
    credentials: "include",
  }),
  tagTypes: ["Cart", "Product", "Review", "Order", "Sales", "Coupon", "Wishlist", "Seller"],
  endpoints: () => ({}),
})
