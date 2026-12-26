import { useState } from "react"
import { Heart } from "lucide-react"
import { useWishlist } from "../hooks/useWishlist"

const WishlistButton = ({ product, className = "" }) => {
  const { isSaved, toggle } = useWishlist(product._id)
  const [wasPressed, setWasPressed] = useState(false)

  return (
    <button
      type="button"
      aria-pressed={isSaved}
      aria-label={isSaved ? `Remove ${product.title} from wishlist` : `Save ${product.title} to wishlist`}
      className={`icon-btn ${className}`}
      onClick={() => { setWasPressed(true); toggle() }}
    >
      <Heart key={isSaved} size={20} className={isSaved ? `fill-danger text-danger ${wasPressed ? "animate-pop" : ""}` : ""} />
    </button>
  )
}

export default WishlistButton
