import { useDispatch, useSelector } from "react-redux"
import { useAuth } from "../../auth/hook/useAuth"
import { errorMessage } from "../../shared/lib/format"
import { setCartOpen, showToast } from "../../shared/state/ui.slice"
import { changeGuestLine, removeGuestLine } from "../state/cart.slice"
import {
  useAddToCartMutation, useDecrementItemMutation, useGetCartQuery,
  useIncrementItemMutation, usePreviewCartQuery, useRemoveItemMutation,
} from "../services/cart.api"

const EMPTY = { items: [], count: 0, subtotal: 0, savings: 0, shipping: 0, total: 0, currency: "INR", freeShippingAbove: null }

/** One cart for signed-in customers (server) and visitors (browser), with the same shape and actions. */
export const useCart = () => {
  const dispatch = useDispatch()
  const { user, isLoading: isUserLoading } = useAuth()
  const lines = useSelector((state) => state.guestCart)

  const account = useGetCartQuery(undefined, { skip: !user })
  const guest = usePreviewCartQuery(lines, { skip: isUserLoading || Boolean(user) || lines.length === 0 })
  const source = user ? account : guest
  const isEmptyGuest = !isUserLoading && !user && lines.length === 0
  const cart = isEmptyGuest ? EMPTY : source.data

  const [addToCart, adding] = useAddToCartMutation()
  const [incrementItem, incrementing] = useIncrementItemMutation()
  const [decrementItem, decrementing] = useDecrementItemMutation()
  const [removeItem, removing] = useRemoveItemMutation()

  const act = async (mutation, guestAction, line) => {
    if (!user) {
      dispatch(guestAction)
      return true
    }
    try {
      await mutation(line).unwrap()
      return true
    } catch (error) {
      dispatch(showToast(errorMessage(error), "error"))
      return false
    }
  }

  const add = async ({ productId, variantId, quantity = 1 }) => {
    const line = { productId, variantId, quantity }
    const isAdded = await act(addToCart, changeGuestLine({ productId, variantId, by: quantity }), line)
    if (isAdded) dispatch(setCartOpen(true))
    return isAdded
  }

  return {
    cart: cart ?? EMPTY,
    isLoading: !cart && !source.isError,
    error: cart ? null : source.error,
    retry: source.refetch,
    isUpdating: [adding, incrementing, decrementing, removing].some((state) => state.isLoading) || source.isFetching,
    add,
    increment: (line) => act(incrementItem, changeGuestLine({ ...line, by: 1 }), line),
    decrement: (line) => act(decrementItem, changeGuestLine({ ...line, by: -1 }), line),
    remove: (line) => act(removeItem, removeGuestLine(line), line),
  }
}
