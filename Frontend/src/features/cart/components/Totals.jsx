import Rolling from "../../shared/components/Rolling"
import { money } from "../../shared/lib/format"

const Row = ({ label, children }) => (
  <div className="flex justify-between gap-4"><dt>{label}</dt><dd className="tabular-nums">{children}</dd></div>
)

const Totals = ({ subtotal, savings = 0, discount = 0, shipping, total, currency, couponCode }) => (
  <dl className="space-y-2.5 text-sm">
    <Row label="Subtotal">{money(subtotal, currency)}</Row>
    {discount > 0 && <Row label={`Coupon ${couponCode}`}>−{money(discount, currency)}</Row>}
    <Row label="Delivery">{shipping > 0 ? money(shipping, currency) : "Free"}</Row>
    <div className="flex justify-between gap-4 border-t border-line pt-3 text-lg font-bold">
      <dt>Total</dt><dd className="overflow-hidden tabular-nums"><Rolling value={money(total, currency)} /></dd>
    </div>
    {savings + discount > 0 && (
      <p className="bg-sand px-3 py-2 font-semibold text-night">You save {money(savings + discount, currency)} on this order</p>
    )}
  </dl>
)

export default Totals
