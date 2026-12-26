import { api } from "../../../app/api"

const cartOf = (response) => response.cart

async function storeCart(_arg, { dispatch, queryFulfilled }) {
  try {
    const { data } = await queryFulfilled
    dispatch(cartApi.util.upsertQueryData("getCart", undefined, data))
  } catch {
    // Reported by useCart
  }
}

/** Every cart change answers with the whole updated cart, so there is nothing to refetch or guess. */
const change = (method, path) => ({
  query: ({ productId, variantId, quantity }) => ({
    url: `/cart/${path}/${productId}/${variantId}`, method, ...(method === "POST" && { body: { quantity } }),
  }),
  transformResponse: cartOf,
  onQueryStarted: storeCart,
})

export const cartApi = api.injectEndpoints({
  endpoints: (build) => ({
    getCart: build.query({ query: () => "/cart", transformResponse: cartOf, providesTags: ["Cart"] }),
    previewCart: build.query({
      query: (items) => ({ url: "/cart/preview", method: "POST", body: { items } }), transformResponse: cartOf,
    }),
    mergeCart: build.mutation({
      query: (items) => ({ url: "/cart/merge", method: "POST", body: { items } }),
      transformResponse: cartOf,
      onQueryStarted: storeCart,
    }),
    addToCart: build.mutation(change("POST", "add")),
    incrementItem: build.mutation(change("PATCH", "quantity/increment")),
    decrementItem: build.mutation(change("PATCH", "quantity/decrement")),
    removeItem: build.mutation(change("DELETE", "remove")),
  }),
})

export const {
  useGetCartQuery, usePreviewCartQuery, useMergeCartMutation, useAddToCartMutation,
  useIncrementItemMutation, useDecrementItemMutation, useRemoveItemMutation,
} = cartApi
