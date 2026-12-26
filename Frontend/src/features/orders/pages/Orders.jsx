import { Link, useSearchParams } from "react-router"
import Pager from "../../shared/components/Pager"
import Photo from "../../shared/components/Photo"
import { EmptyState, ErrorState, PageLoader } from "../../shared/components/States"
import { money, plural, shortDate } from "../../shared/lib/format"
import { StatusBadge } from "../components/OrderParts"
import { useGetOrdersQuery } from "../services/order.api"

const Orders = () => {
  const [params, setParams] = useSearchParams()
  const page = Math.max(1, Number(params.get("page")) || 1)
  const { data, error, refetch } = useGetOrdersQuery(page, { refetchOnMountOrArgChange: true })

  return (
    <div className="page max-w-4xl">
      <title>Your orders | Snitch</title>
      <h1 className="title mb-8">Your orders</h1>
      {error && <ErrorState error={error} onRetry={refetch} />}
      {!data && !error && <PageLoader />}
      {data?.total === 0 && (
        <EmptyState title="No orders yet" action={<Link to="/menu" className="btn btn-primary">Shop everything</Link>}>
          Orders appear here as soon as you place them.
        </EmptyState>
      )}
      <ul className="space-y-4">
        {data?.orders.map((order) => (
          <li key={order._id}>
            <Link to={`/orders/${order._id}`} className="flex flex-wrap items-center gap-x-6 gap-y-4 border border-line bg-white p-5 transition-colors hover:border-ink">
              <span className="flex -space-x-6">
                {order.items.slice(0, 3).map((item) => (
                  <span key={item._id} className="block h-20 w-15 border-2 border-white bg-line"><Photo src={item.image} alt="" sizes="60px" /></span>
                ))}
              </span>
              <span className="min-w-40 flex-1">
                <span className="block font-semibold">{order.orderNumber}</span>
                <span className="text-sm text-concrete">
                  {shortDate(order.createdAt)}, {plural(order.items.reduce((sum, item) => sum + item.quantity, 0), "item")}
                </span>
              </span>
              <span className="font-semibold tabular-nums">{money(order.total, order.currency)}</span>
              <StatusBadge status={order.status} />
            </Link>
          </li>
        ))}
      </ul>
      {data && <Pager page={page} pages={data.pages} onChange={(next) => setParams({ page: next })} />}
    </div>
  )
}

export default Orders
