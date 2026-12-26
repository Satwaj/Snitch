import { api } from "../../../app/api"

const orderOf = (response) => response.order

export const orderApi = api.injectEndpoints({
  endpoints: (build) => ({
    createOrder: build.mutation({
      query: (body) => ({ url: "/orders", method: "POST", body }),
      // Paying online changes nothing until it is verified
      invalidatesTags: (result) => (result && !result.razorpay ? ["Order", "Cart", "Product"] : []),
    }),
    verifyPayment: build.mutation({
      query: (body) => ({ url: "/orders/verify", method: "POST", body }),
      transformResponse: orderOf,
      invalidatesTags: ["Order", "Cart", "Product"],
    }),
    previewCoupon: build.mutation({ query: (code) => ({ url: "/coupons/preview", method: "POST", body: { code } }) }),

    getOrders: build.query({ query: (page) => `/orders?page=${page}`, providesTags: ["Order"] }),
    getOrder: build.query({ query: (id) => `/orders/${id}`, transformResponse: orderOf, providesTags: ["Order"] }),
    cancelOrder: build.mutation({
      query: (id) => ({ url: `/orders/${id}/cancel`, method: "POST" }),
      transformResponse: orderOf,
      invalidatesTags: ["Order", "Product"],
    }),
    trackOrder: build.query({ query: (params) => ({ url: "/orders/track", params }), transformResponse: orderOf }),

    getSalesSummary: build.query({ query: () => "/orders/sales/summary", providesTags: ["Sales"] }),
    getSalesOrders: build.query({
      query: ({ page, status }) => ({ url: "/orders/sales", params: { page, ...(status && { status }) } }),
      providesTags: ["Sales"],
    }),
    updateOrderStatus: build.mutation({
      query: ({ id, ...body }) => ({ url: `/orders/${id}/status`, method: "PATCH", body }),
      invalidatesTags: ["Sales", "Order"],
    }),

    getCoupons: build.query({
      query: () => "/coupons", transformResponse: (response) => response.coupons, providesTags: ["Coupon"],
    }),
    createCoupon: build.mutation({
      query: (body) => ({ url: "/coupons", method: "POST", body }), invalidatesTags: ["Coupon"],
    }),
    setCouponActive: build.mutation({
      query: ({ id, active }) => ({ url: `/coupons/${id}`, method: "PATCH", body: { active } }), invalidatesTags: ["Coupon"],
    }),
  }),
})

export const {
  useCreateOrderMutation, useVerifyPaymentMutation, usePreviewCouponMutation,
  useGetOrdersQuery, useGetOrderQuery, useCancelOrderMutation, useTrackOrderQuery,
  useGetSalesSummaryQuery, useGetSalesOrdersQuery, useUpdateOrderStatusMutation,
  useGetCouponsQuery, useCreateCouponMutation, useSetCouponActiveMutation,
} = orderApi
