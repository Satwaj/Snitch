import { money } from "../../shared/lib/format"

/** Shows nothing unless the shop charges for delivery (SHIPPING_FEE on the server). */
const FreeShipping = ({ cart }) => {
  if (!cart.freeShippingAbove || cart.items.length === 0) return null
  const missing = cart.freeShippingAbove - cart.subtotal

  return (
    <div className="text-sm">
      <p>{missing > 0 ? <>Spend <strong>{money(missing)}</strong> more for free delivery</> : <strong>You have free delivery</strong>}</p>
      <div className="mt-2 h-1.5 bg-line">
        <div
          className="h-full origin-left bg-camel transition-transform duration-700 ease-out-soft"
          style={{ transform: `scaleX(${Math.min(1, cart.subtotal / cart.freeShippingAbove)})` }}
        />
      </div>
    </div>
  )
}

export default FreeShipping
