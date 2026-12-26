import { Heart } from "lucide-react"
import { useWishlist } from "../hooks/useWishlist"

const WishlistButton = ({ product, className = "" }) => {
  const { isSaved, toggle } = useWishlist(product._id)

  return (
    <button
      type="button"
      aria-pressed={isSaved}
      aria-label={isSaved ? `Remove ${product.title} from wishlist` : `Save ${product.title} to wishlist`}
      className={`icon-btn ${className}`}
      onClick={toggle}
    >
      <Heart key={isSaved} size={20} className={isSaved ? "animate-pop fill-danger text-danger" : ""} />
    </button>
  )
}

export default WishlistButton
