import { Link } from "react-router"
import { AnimatePresence } from "framer-motion"
import * as m from "framer-motion/m"
import Photo from "../../shared/components/Photo"
import Quantity from "../../shared/components/Quantity"
import { money } from "../../shared/lib/format"
import { useCart } from "../hook/useCart"

const Notice = ({ item }) => {
  const { stock } = item.variant
  if (stock === 0) return <p className="mt-1 text-sm font-semibold text-danger">Sold out. Remove it to continue.</p>
  if (!item.isAvailable) return <p className="mt-1 text-sm font-semibold text-danger">Only {stock} left. Lower the quantity to continue.</p>
  if (item.previousAmount) {
    return <p className="mt-1 text-sm text-bronze">Price changed from {money(item.previousAmount, item.price.currency)} since you added it.</p>
  }
  return null
}

const CartLines = ({ onNavigate }) => {
  const { cart, increment, decrement, remove, isUpdating } = useCart()

  return (
    <ul className="divide-y divide-line">
      <AnimatePresence initial={false}>
        {cart.items.map((item) => {
          const line = { productId: item.product._id, variantId: item.variant._id }
          return (
            <m.li
              key={item.variant._id} layout
              initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }} className="overflow-hidden"
            >
              <div className="flex gap-4 py-5">
                <Link to={`/product/${line.productId}`} className="h-28 w-21 shrink-0 bg-line" tabIndex={-1} aria-hidden="true" onClick={onNavigate}>
                  <Photo src={item.image} alt="" sizes="84px" />
                </Link>
                <div className="min-w-0 flex-1">
                  <div className="flex justify-between gap-3">
                    <Link to={`/product/${line.productId}`} className="font-medium hover:underline" onClick={onNavigate}>{item.product.title}</Link>
                    <span className="font-semibold tabular-nums">{money(item.lineTotal, item.price.currency)}</span>
                  </div>
                  <p className="text-sm text-concrete">
                    {Object.entries(item.variant.attributes).map(([name, value]) => `${name} ${value}`).join(", ")}
                  </p>
                  {(item.quantity > 1 || item.compareAtAmount) && (
                    <p className="text-sm text-concrete tabular-nums">
                      {money(item.price.amount, item.price.currency)}{item.quantity > 1 && " each"}
                      {item.compareAtAmount && <s className="ml-2">{money(item.compareAtAmount, item.price.currency)}</s>}
                    </p>
                  )}
                  <Notice item={item} />
                  <div className="mt-3 flex items-center justify-between">
                    <Quantity
                      value={item.quantity} max={Math.min(item.variant.stock, 20)} label={item.product.title} disabled={isUpdating}
                      onDecrease={() => decrement(line)} onIncrease={() => increment(line)}
                    />
                    <button type="button" className="link p-2 text-sm" disabled={isUpdating} aria-label={`Remove ${item.product.title}`} onClick={() => remove(line)}>
                      Remove
                    </button>
                  </div>
                </div>
              </div>
            </m.li>
          )
        })}
      </AnimatePresence>
    </ul>
  )
}

export default CartLines
