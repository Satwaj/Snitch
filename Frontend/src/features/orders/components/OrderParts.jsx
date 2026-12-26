import { Link } from "react-router"
import * as m from "framer-motion/m"
import { Check, X } from "lucide-react"
import Photo from "../../shared/components/Photo"
import { FULFILMENT_STEPS, STATUS_LABELS } from "../../shared/lib/constants"
import { money, shortDate } from "../../shared/lib/format"

export const StatusBadge = ({ status }) => {
  const tone = { delivered: "bg-success text-white", cancelled: "bg-line text-ink" }[status] || "bg-sand text-night"
  return <span className={`inline-block px-2.5 py-1 text-xs font-semibold whitespace-nowrap ${tone}`}>{STATUS_LABELS[status]}</span>
}

/** Progress of an order. The line draws itself down to the current step. */
export const OrderTimeline = ({ order }) => {
  const reached = Object.fromEntries(order.statusHistory.map((entry) => [entry.status, entry.at]))

  if (order.status === "cancelled") {
    return (
      <p className="flex items-center gap-3 font-semibold">
        <span className="grid size-8 place-items-center rounded-full bg-line"><X size={16} /></span>
        Cancelled{reached.cancelled && ` on ${shortDate(reached.cancelled)}`}
      </p>
    )
  }

  const current = FULFILMENT_STEPS.indexOf(order.status)

  return (
    <ol className="relative">
      <span aria-hidden="true" className="absolute top-4 bottom-4 left-[15px] w-0.5 bg-line" />
      <span aria-hidden="true" className="absolute top-4 bottom-4 left-[15px] w-0.5 overflow-hidden">
        <m.span
          className="block h-full origin-top bg-camel" initial={{ scaleY: 0 }}
          animate={{ scaleY: Math.max(current, 0) / (FULFILMENT_STEPS.length - 1) }}
          transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1] }}
        />
      </span>
      {FULFILMENT_STEPS.map((step, index) => {
        const isDone = index <= current
        return (
          <li key={step} aria-current={index === current ? "step" : undefined} className="relative flex h-14 items-start gap-4 last:h-8">
            <m.span
              initial={{ scale: 0.6 }} animate={{ scale: 1 }} transition={{ delay: isDone ? 0.15 + index * 0.18 : 0, type: "spring", bounce: 0.5 }}
              className={`grid size-8 shrink-0 place-items-center rounded-full ${isDone ? "bg-camel text-snow" : "border-2 border-line bg-white"}`}
            >
              {isDone && <Check size={16} strokeWidth={3} />}
            </m.span>
            <span className={`flex-1 pt-1 ${isDone ? "font-semibold" : "text-concrete"}`}>{STATUS_LABELS[step]}</span>
            {reached[step] && <span className="pt-1 text-sm text-concrete">{shortDate(reached[step])}</span>}
          </li>
        )
      })}
    </ol>
  )
}

export const OrderItems = ({ items, showStatus = false }) => (
  <ul className="divide-y divide-line">
    {items.map((item) => (
      <li key={item._id} className="flex gap-4 py-4 first:pt-0 last:pb-0">
        <span className="block h-24 w-18 shrink-0 bg-line"><Photo src={item.image} alt="" sizes="72px" /></span>
        <div className="min-w-0 flex-1 text-sm">
          {item.product
            ? <Link to={`/product/${item.product}`} className="text-base font-medium hover:underline">{item.title}</Link>
            : <span className="text-base font-medium">{item.title}</span>}
          <p className="text-concrete">
            {[...Object.entries(item.attributes || {}).map(([name, value]) => `${name} ${value}`), `Quantity ${item.quantity}`].join(", ")}
          </p>
          {showStatus && <p className="mt-2"><StatusBadge status={item.status} /></p>}
          {item.trackingNumber && <p className="mt-2">{item.carrier || "Tracking number"}: <strong>{item.trackingNumber}</strong></p>}
        </div>
        {item.price && <span className="font-semibold tabular-nums">{money(item.price.amount * item.quantity, item.price.currency)}</span>}
      </li>
    ))}
  </ul>
)
