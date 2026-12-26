import { useDispatch } from "react-redux"
import { useLocation, useNavigate } from "react-router"
import { useAuth } from "../../auth/hook/useAuth"
import { useToggleWishlistMutation } from "../../auth/services/auth.api"
import { errorMessage } from "../../shared/lib/format"
import { showToast } from "../../shared/state/ui.slice"

export const useWishlist = (productId) => {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const { pathname, search } = useLocation()
  const { user } = useAuth()
  const [toggleWishlist] = useToggleWishlistMutation()
  const isSaved = Boolean(user?.wishlist.includes(productId))

  const toggle = async () => {
    if (!user) {
      dispatch(showToast("Sign in to save products to your wishlist"))
      navigate("/login", { state: { from: pathname + search } })
      return
    }
    try {
      await toggleWishlist({ productId, isSaved }).unwrap()
    } catch (error) {
      dispatch(showToast(errorMessage(error), "error"))
    }
  }

  return { isSaved, toggle }
}
