import { Minus, Plus } from "lucide-react"

const Quantity = ({ value, max, onDecrease, onIncrease, disabled, label }) => (
  <div className="inline-flex items-center border border-line bg-white" role="group" aria-label={`Quantity of ${label}`}>
    <button type="button" className="icon-btn disabled:opacity-30" aria-label="One less" disabled={disabled || value <= 1} onClick={onDecrease}>
      <Minus size={16} />
    </button>
    <span className="w-8 text-center text-sm font-semibold tabular-nums" aria-live="polite">{value}</span>
    <button type="button" className="icon-btn disabled:opacity-30" aria-label="One more" disabled={disabled || value >= max} onClick={onIncrease}>
      <Plus size={16} />
    </button>
  </div>
)

export default Quantity
