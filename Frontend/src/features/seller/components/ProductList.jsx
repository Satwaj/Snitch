import { useDispatch } from "react-redux"
import { Link } from "react-router"
import Photo from "../../shared/components/Photo"
import { EmptyState, ErrorState, PageLoader } from "../../shared/components/States"
import { errorMessage, money } from "../../shared/lib/format"
import { showToast } from "../../shared/state/ui.slice"
import { useDeleteProductMutation, useGetSellerProductsQuery } from "../../products/services/product.api"

const ProductList = () => {
  const dispatch = useDispatch()
  const { data, error, refetch } = useGetSellerProductsQuery()
  const [deleteProduct, { isLoading }] = useDeleteProductMutation()

  if (error) return <ErrorState error={error} onRetry={refetch} />
  if (!data) return <PageLoader />
  if (data.length === 0) {
    return <EmptyState title="Nothing for sale yet" action={<Link to="/seller/create-product" className="btn btn-primary">Add a product</Link>} />
  }

  const remove = async (product) => {
    if (!window.confirm(`Delete ${product.title}? This cannot be undone. Past orders keep their details.`)) return
    try {
      await deleteProduct(product._id).unwrap()
      dispatch(showToast(`${product.title} deleted`))
    } catch (problem) {
      dispatch(showToast(errorMessage(problem), "error"))
    }
  }

  return (
    <ul className="divide-y divide-line border border-line bg-white">
      {data.map((product) => {
        const stock = product.variants.reduce((sum, variant) => sum + variant.stock, 0)
        return (
          <li key={product._id} className="flex flex-wrap items-center gap-x-6 gap-y-3 p-4">
            <span className="block h-20 w-15 shrink-0 bg-line"><Photo src={product.images[0]?.url} alt="" sizes="60px" /></span>
            <div className="min-w-40 flex-1">
              <Link to={`/seller/product/${product._id}`} className="font-semibold hover:underline">{product.title}</Link>
              <p className="text-sm text-concrete">{product.category || "No category, so it is missing from category pages"}</p>
              {/* Only admins get the seller's details; for a seller this is just an id */}
              {product.seller?.fullname && (
                <p className="text-sm text-concrete">
                  Sold by {product.seller.fullname}
                  {["pending", "blocked"].includes(product.seller.sellerStatus) && <strong className="text-danger"> ({product.seller.sellerStatus}, not in the shop)</strong>}
                </p>
              )}
            </div>
            <span className="text-sm tabular-nums">{money(product.price.amount, product.price.currency)}</span>
            <span className={`w-24 text-sm ${stock === 0 ? "font-semibold text-danger" : ""}`}>{stock === 0 ? "Sold out" : `${stock} in stock`}</span>
            <span className="flex gap-4 text-sm">
              <Link to={`/seller/product/${product._id}`} className="link">Edit</Link>
              <button type="button" className="link" disabled={isLoading} onClick={() => remove(product)}>Delete</button>
            </span>
          </li>
        )
      })}
    </ul>
  )
}

export default ProductList
