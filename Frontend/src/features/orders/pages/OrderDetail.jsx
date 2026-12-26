import { useDispatch } from "react-redux"
import { Link, useParams } from "react-router"
import Totals from "../../cart/components/Totals"
import { useCart } from "../../cart/hook/useCart"
import { ErrorState, PageLoader } from "../../shared/components/States"
import { PAYMENT_LABELS } from "../../shared/lib/constants"
import { errorMessage, shortDate } from "../../shared/lib/format"
import { showToast } from "../../shared/state/ui.slice"
import AddressText from "../components/AddressText"
import { OrderItems, OrderTimeline } from "../components/OrderParts"
import { useCancelOrderMutation, useGetOrderQuery } from "../services/order.api"

const HAS_LEFT = ["shipped", "out_for_delivery", "delivered"]

const OrderDetail = () => {
  const { orderId } = useParams()
  const dispatch = useDispatch()
  const { data: order, error, refetch } = useGetOrderQuery(orderId, { refetchOnMountOrArgChange: true })
  const { add, isUpdating } = useCart()
  const [cancelOrder, { isLoading: isCancelling }] = useCancelOrderMutation()

  if (error) return <div className="page"><ErrorState error={error} onRetry={refetch} /></div>
  if (!order) return <PageLoader />

  const canCancel = ["confirmed", "processing"].includes(order.status) && !order.items.some((item) => HAS_LEFT.includes(item.status))
  const hasSplitShipping = new Set(order.items.map((item) => item.status)).size > 1

  // One at a time: each answer is the whole cart, so parallel requests could show an older one last
  const orderAgain = async () => {
    for (const item of order.items) await add({ productId: item.product, variantId: item.variant, quantity: item.quantity })
  }

  const cancel = async () => {
    if (!window.confirm(`Cancel order ${order.orderNumber}? This cannot be undone.`)) return
    try {
      const cancelled = await cancelOrder(order._id).unwrap()
      dispatch(showToast(cancelled.payment.status === "refunded" ? "Order cancelled. Your refund has started." : "Order cancelled"))
    } catch (problem) {
      dispatch(showToast(errorMessage(problem), "error"))
    }
  }

  return (
    <div className="page">
      <title>{`${order.orderNumber} | Snitch`}</title>
      <Link to="/orders" className="link no-print text-sm">All orders</Link>
      <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="title">{order.orderNumber}</h1>
          <p className="mt-1 text-concrete">Placed {shortDate(order.createdAt)}</p>
        </div>
        <div className="no-print flex flex-wrap gap-3">
          <button type="button" className="btn btn-primary btn-sm" disabled={isUpdating} onClick={orderAgain}>Order again</button>
          <button type="button" className="btn btn-outline btn-sm" onClick={() => window.print()}>Print receipt</button>
          {canCancel && <button type="button" className="btn btn-outline btn-sm" disabled={isCancelling} onClick={cancel}>Cancel order</button>}
        </div>
      </div>

      <div className="mt-10 grid items-start gap-10 lg:grid-cols-[1fr_380px]">
        <div className="space-y-10">
          <section className="border border-line bg-white p-6" aria-label="Progress"><OrderTimeline order={order} /></section>
          <section><h2 className="mb-5 text-xl font-bold">Items</h2><OrderItems items={order.items} showStatus={hasSplitShipping} /></section>
        </div>
        <aside className="space-y-6 border border-line bg-white p-6">
          <Totals {...order} />
          <div className="border-t border-line pt-5 text-sm">
            <h2 className="mb-1 font-semibold">Payment</h2>
            <p>{order.payment.method === "cod" ? "Cash on delivery" : "Online payment"}</p>
            {(order.status !== "cancelled" || order.payment.status !== "pending") && <p className="text-concrete">{PAYMENT_LABELS[order.payment.status]}</p>}
          </div>
          <div className="border-t border-line pt-5"><h2 className="mb-1 text-sm font-semibold">Delivery address</h2><AddressText address={order.address} /></div>
        </aside>
      </div>
    </div>
  )
}

export default OrderDetail
