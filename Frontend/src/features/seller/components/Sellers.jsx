import { useDispatch } from "react-redux"
import { useGetSellersQuery, useSetSellerStatusMutation } from "../../products/services/product.api"
import { EmptyState, ErrorState, PageLoader } from "../../shared/components/States"
import { errorMessage, plural } from "../../shared/lib/format"
import { showToast } from "../../shared/state/ui.slice"

const LABELS = {
  pending: ["Waiting for approval", "bg-sand text-night"],
  approved: ["Approved", "bg-success text-white"],
  blocked: ["Blocked", "bg-line text-ink"],
}

const Sellers = () => {
  const dispatch = useDispatch()
  const { data, error, refetch } = useGetSellersQuery(undefined, { refetchOnMountOrArgChange: true })
  const [setStatus, { isLoading }] = useSetSellerStatusMutation()

  if (error) return <ErrorState error={error} onRetry={refetch} />
  if (!data) return <PageLoader />
  if (data.length === 0) return <EmptyState title="No sellers yet" />

  const decide = async (seller, status) => {
    if (status === "blocked" && !window.confirm(`Block ${seller.fullname}? Their products leave the shop straight away. You can approve them again later.`)) return
    try {
      await setStatus({ id: seller._id, status }).unwrap()
      dispatch(showToast(`${seller.fullname} ${status}`))
    } catch (problem) {
      dispatch(showToast(errorMessage(problem), "error"))
    }
  }

  return (
    <ul className="divide-y divide-line border border-line bg-white">
      {data.map((seller) => {
        const [label, tone] = LABELS[seller.sellerStatus]
        return (
          <li key={seller._id} className="flex flex-wrap items-center gap-x-6 gap-y-3 p-5">
            <div className="min-w-48 flex-1">
              <p className="font-semibold">{seller.fullname}</p>
              <p className="text-sm break-all text-concrete">{[seller.email, seller.contact].filter(Boolean).join(", ")}</p>
            </div>
            <span className="text-sm">{plural(seller.products, "product")}</span>
            <span className={`px-2.5 py-1 text-xs font-semibold ${tone}`}>{label}</span>
            <span className="flex gap-2">
              {seller.sellerStatus !== "approved" && (
                <button type="button" className="btn btn-primary btn-sm" disabled={isLoading} onClick={() => decide(seller, "approved")}>Approve</button>
              )}
              {seller.sellerStatus !== "blocked" && (
                <button type="button" className="btn btn-outline btn-sm" disabled={isLoading} onClick={() => decide(seller, "blocked")}>Block</button>
              )}
            </span>
          </li>
        )
      })}
    </ul>
  )
}

export default Sellers
