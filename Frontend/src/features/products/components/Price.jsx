import { money } from "../../shared/lib/format"

const Price = ({ price, compareAtAmount, isRange = false, className = "" }) => {
  const isReduced = compareAtAmount > price.amount

  return (
    <p className={`flex flex-wrap items-baseline gap-x-2 ${className}`}>
      <span className="font-semibold tabular-nums">{isRange && "From "}{money(price.amount, price.currency)}</span>
      {isReduced && (
        <>
          <span className="sr-only">Original price</span>
          <s className="text-concrete tabular-nums">{money(compareAtAmount, price.currency)}</s>
        </>
      )}
    </p>
  )
}

export default Price
