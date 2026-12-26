import { Link } from "react-router"
import { useAuth } from "../../auth/hook/useAuth"
import { useGetWishlistQuery } from "../../auth/services/auth.api"
import { ProductGrid, ProductGridSkeleton } from "../../products/components/ProductCard"
import { EmptyState, ErrorState } from "../../shared/components/States"

const Wishlist = () => {
  const { user } = useAuth()
  const { data, error, refetch } = useGetWishlistQuery()
  // Filtered by the live list, so removing one takes it off the page straight away
  const products = data?.filter((product) => user.wishlist.includes(product._id))

  return (
    <div className="page">
      <title>Wishlist | Snitch</title>
      <h1 className="title mb-8">Wishlist</h1>
      {error && <ErrorState error={error} onRetry={refetch} />}
      {!data && !error && <ProductGridSkeleton count={4} />}
      {products?.length === 0 && (
        <EmptyState title="Nothing saved yet" action={<Link to="/menu" className="btn btn-primary">Shop everything</Link>}>
          Tap the heart on any product to keep it here.
        </EmptyState>
      )}
      {products?.length > 0 && <ProductGrid products={products} />}
    </div>
  )
}

export default Wishlist
