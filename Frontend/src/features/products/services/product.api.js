import { api } from "../../../app/api"

const productOf = (response) => response.product
const saved = { transformResponse: productOf, invalidatesTags: ["Product"] }

export const productApi = api.injectEndpoints({
  endpoints: (build) => ({
    getProducts: build.query({
      query: (filters) => ({
        url: "/products",
        params: Object.fromEntries(Object.entries(filters).filter(([, value]) => value)),
      }),
      providesTags: ["Product"],
    }),
    getProduct: build.query({
      query: (id) => `/products/detail/${id}`, transformResponse: productOf, providesTags: ["Product"],
    }),

    getReviews: build.query({
      query: (id) => `/products/${id}/reviews`, transformResponse: (response) => response.reviews, providesTags: ["Review"],
    }),
    saveReview: build.mutation({
      query: ({ productId, ...body }) => ({ url: `/products/${productId}/reviews`, method: "PUT", body }),
      invalidatesTags: ["Review", "Product"],
    }),
    deleteReview: build.mutation({
      query: (productId) => ({ url: `/products/${productId}/reviews`, method: "DELETE" }),
      invalidatesTags: ["Review", "Product"],
    }),

    getSellerProducts: build.query({
      query: () => "/products/seller", transformResponse: (response) => response.products, providesTags: ["Product"],
    }),
    getSellers: build.query({
      query: () => "/sellers", transformResponse: (response) => response.sellers, providesTags: ["Seller"],
    }),
    setSellerStatus: build.mutation({
      query: ({ id, status }) => ({ url: `/sellers/${id}`, method: "PATCH", body: { status } }),
      // Approving or blocking puts products in or out of the shop
      invalidatesTags: ["Seller", "Product", "Cart", "Wishlist"],
    }),

    createProduct: build.mutation({ query: (body) => ({ url: "/products", method: "POST", body }), ...saved }),
    updateProduct: build.mutation({
      query: ({ id, ...body }) => ({ url: `/products/${id}`, method: "PATCH", body }), ...saved,
    }),
    deleteProduct: build.mutation({ query: (id) => ({ url: `/products/${id}/delete`, method: "POST" }), ...saved }),
    addVariant: build.mutation({
      query: ({ id, body }) => ({ url: `/products/${id}/variants`, method: "POST", body }), ...saved,
    }),
    updateVariant: build.mutation({
      query: ({ id, variantId, ...body }) => ({ url: `/products/${id}/variants/${variantId}`, method: "PATCH", body }), ...saved,
    }),
    deleteVariant: build.mutation({
      query: ({ id, variantId }) => ({ url: `/products/${id}/variants/delete/${variantId}`, method: "POST" }), ...saved,
    }),
  }),
})

export const {
  useGetProductsQuery, useGetProductQuery, useGetReviewsQuery, useSaveReviewMutation, useDeleteReviewMutation,
  useGetSellerProductsQuery, useCreateProductMutation, useUpdateProductMutation, useDeleteProductMutation,
  useAddVariantMutation, useUpdateVariantMutation, useDeleteVariantMutation, useGetSellersQuery, useSetSellerStatusMutation,
  usePrefetch,
} = productApi
