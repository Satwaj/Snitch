import { useState } from "react"
import { useDispatch } from "react-redux"
import AddressText from "../../orders/components/AddressText"
import { OrderItems, StatusBadge } from "../../orders/components/OrderParts"
import { useGetSalesOrdersQuery, useUpdateOrderStatusMutation } from "../../orders/services/order.api"
import Pager from "../../shared/components/Pager"
import { EmptyState, ErrorState, PageLoader } from "../../shared/components/States"
import { FULFILMENT_STEPS, PAYMENT_LABELS, STATUS_LABELS } from "../../shared/lib/constants"
import { errorMessage, money, shortDate } from "../../shared/lib/format"
import { showToast } from "../../shared/state/ui.slice"

const UpdateForm = ({ order }) => {
  const dispatch = useDispatch()
  const [updateStatus, { isLoading }] = useUpdateOrderStatusMutation()
  // The least advanced of the visible items is what still needs doing
  const current = Math.min(...order.items.map((item) => FULFILMENT_STEPS.indexOf(item.status)))
  const next = FULFILMENT_STEPS.slice(current + 1)
  const [status, setStatus] = useState(next[0])

  if (order.status === "cancelled" || current < 0 || next.length === 0) return null
  const selected = next.includes(status) ? status : next[0]

  const submit = async (event) => {
    event.preventDefault()
    try {
      await updateStatus({ id: order._id, ...Object.fromEntries(new FormData(event.currentTarget)) }).unwrap()
      dispatch(showToast(`${order.orderNumber}: ${STATUS_LABELS[selected].toLowerCase()}`))
    } catch (error) {
      dispatch(showToast(errorMessage(error), "error"))
    }
  }

  return (
    <form onSubmit={submit} className="flex flex-wrap gap-3 border-t border-line pt-5">
      <select name="status" aria-label="New status" className="input w-auto py-2 text-sm" value={selected} onChange={(event) => setStatus(event.target.value)}>
        {next.map((step) => <option key={step} value={step}>{STATUS_LABELS[step]}</option>)}
      </select>
      {selected === "shipped" && (
        <>
          <input name="carrier" className="input w-40 py-2 text-sm" placeholder="Courier" aria-label="Courier" maxLength={80} />
          <input name="trackingNumber" className="input w-48 py-2 text-sm" placeholder="Tracking number" aria-label="Tracking number" maxLength={80} />
        </>
      )}
      <button type="submit" className="btn btn-primary btn-sm" disabled={isLoading}>Update order</button>
    </form>
  )
}

const SalesOrders = () => {
  const [page, setPage] = useState(1)
  const [status, setStatus] = useState("")
  const { data, error, refetch } = useGetSalesOrdersQuery({ page, status }, { refetchOnMountOrArgChange: true })

  return (
    <div>
      <select className="input mb-6 w-auto py-2 text-sm" aria-label="Show orders with status" value={status} onChange={(event) => { setStatus(event.target.value); setPage(1) }}>
        <option value="">All orders</option>
        {[...FULFILMENT_STEPS, "cancelled"].map((step) => <option key={step} value={step}>{STATUS_LABELS[step]}</option>)}
      </select>
      {error && <ErrorState error={error} onRetry={refetch} />}
      {!data && !error && <PageLoader />}
      {data?.total === 0 && <EmptyState title={status ? "No orders with this status" : "No orders yet"} />}
      <ul className="space-y-6">
        {data?.orders.map((order) => (
          <li key={order._id} className="space-y-5 border border-line bg-white p-6">
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
              <h2 className="text-lg font-bold">{order.orderNumber}</h2>
              <span className="text-sm text-concrete">{shortDate(order.createdAt)}</span>
              <StatusBadge status={order.status} />
              <span className="ml-auto font-semibold">
                {money(order.total ?? order.items.reduce((sum, item) => sum + item.price.amount * item.quantity, 0), order.currency)}
              </span>
            </div>
            <div className="grid gap-6 md:grid-cols-[1fr_260px]">
              <OrderItems items={order.items} showStatus />
              <div className="space-y-3">
                <AddressText address={order.address} />
                <p className="text-sm">{order.payment.method === "cod" ? "Cash on delivery" : "Online payment"}: {PAYMENT_LABELS[order.payment.status].toLowerCase()}</p>
              </div>
            </div>
            <UpdateForm order={order} />
          </li>
        ))}
      </ul>
      {data && <Pager page={page} pages={data.pages} onChange={setPage} />}
    </div>
  )
}

export default SalesOrders
