import { api } from "../../../app/api"

/** These answer with the updated user, which goes straight into the getMe cache. */
const storesUser = {
  async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
    try {
      const { data } = await queryFulfilled
      dispatch(authApi.util.upsertQueryData("getMe", undefined, data.user))
    } catch {
      // The component that called the mutation shows the error
    }
  },
}

export const authApi = api.injectEndpoints({
  endpoints: (build) => ({
    getMe: build.query({
      // "Not signed in" is a normal answer here. As an error it would be asked again by every component.
      query: () => ({ url: "/auth/me", validateStatus: (response) => response.ok || response.status === 401 }),
      transformResponse: (response) => response.user ?? null,
    }),
    login: build.mutation({ query: (body) => ({ url: "/auth/login", method: "POST", body }), ...storesUser }),
    register: build.mutation({ query: (body) => ({ url: "/auth/register", method: "POST", body }), ...storesUser }),
    updateProfile: build.mutation({ query: (body) => ({ url: "/auth/me", method: "PATCH", body }), ...storesUser }),
    changePassword: build.mutation({ query: (body) => ({ url: "/auth/change-password", method: "POST", body }) }),
    logout: build.mutation({
      query: () => ({ url: "/auth/logout", method: "POST" }),
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          await queryFulfilled
          // Drops everything fetched for this account, not just the user
          dispatch(api.util.resetApiState())
        } catch {
          // Still signed in; the menu shows the error
        }
      },
    }),

    addAddress: build.mutation({
      query: (body) => ({ url: "/account/addresses", method: "POST", body }),
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled
          dispatch(authApi.util.updateQueryData("getMe", undefined, (user) => { user.addresses = data.addresses }))
        } catch {
          // Shown by the form
        }
      },
    }),
    updateAddress: build.mutation({
      query: ({ id, ...body }) => ({ url: `/account/addresses/${id}`, method: "PUT", body }), ...storesUser,
    }),
    deleteAddress: build.mutation({
      query: (id) => ({ url: `/account/addresses/${id}`, method: "DELETE" }), ...storesUser,
    }),

    getWishlist: build.query({
      query: () => "/account/wishlist", transformResponse: (response) => response.products, providesTags: ["Wishlist"],
    }),
    toggleWishlist: build.mutation({
      query: ({ productId, isSaved }) => ({ url: `/account/wishlist/${productId}`, method: isSaved ? "DELETE" : "PUT" }),
      invalidatesTags: ["Wishlist"],
      // The heart responds at once and flips back if the request fails
      onQueryStarted({ productId, isSaved }, { dispatch, queryFulfilled }) {
        const patch = dispatch(authApi.util.updateQueryData("getMe", undefined, (user) => {
          user.wishlist = isSaved ? user.wishlist.filter((id) => id !== productId) : [...user.wishlist, productId]
        }))
        queryFulfilled.catch(patch.undo)
      },
    }),
    subscribe: build.mutation({ query: (body) => ({ url: "/newsletter", method: "POST", body }) }),
  }),
})

export const {
  useGetMeQuery, useLoginMutation, useRegisterMutation, useUpdateProfileMutation, useChangePasswordMutation,
  useLogoutMutation, useAddAddressMutation, useUpdateAddressMutation, useDeleteAddressMutation,
  useGetWishlistQuery, useToggleWishlistMutation, useSubscribeMutation,
} = authApi
