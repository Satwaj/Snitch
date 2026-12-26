import { useEffect, useRef, useState } from "react"
import { useDispatch } from "react-redux"
import { useNavigate } from "react-router"
import { useCart } from "../../cart/hook/useCart"
import Quantity from "../../shared/components/Quantity"
import { money } from "../../shared/lib/format"
import { setCartOpen, setQuickView } from "../../shared/state/ui.slice"
import { attributesOf } from "../hooks/useVariant"

const StockNote = ({ stock }) => {
  const [tone, text] = stock === 0 ? ["text-danger", "Sold out"] : stock <= 5 ? ["text-bronze", `Only ${stock} left`] : ["text-success", "In stock"]
  return <p className={`text-sm font-semibold ${tone}`} aria-live="polite">{text}</p>
}

/** Follows along on phones once the real button has scrolled away. */
const BuyBar = ({ anchor, price, label, ...button }) => {
  const [isShown, setIsShown] = useState(false)

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => setIsShown(!entry.isIntersecting && entry.boundingClientRect.top < 0))
    observer.observe(anchor.current)
    return () => observer.disconnect()
  }, [anchor])

  return (
    <div
      inert={!isShown}
      className={`no-print fixed inset-x-0 bottom-0 z-30 flex items-center gap-4 border-t border-line bg-white px-5 py-3 transition-transform duration-400 ease-out-soft lg:hidden ${isShown ? "" : "translate-y-full"}`}
    >
      <span className="text-lg font-semibold tabular-nums">{money(price.amount, price.currency)}</span>
      <button type="button" className="btn btn-primary flex-1" {...button}>{label}</button>
    </div>
  )
}

/** Options, stock, quantity and the two buttons. `choice` comes from useVariant. */
const BuyBox = ({ product, choice, price, hasBar = false }) => {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const { add, isUpdating } = useCart()
  const anchor = useRef(null)
  const { variant, stock, quantity, maxQuantity, setQuantity, options, matchFor, choose } = choice
  const isDisabled = stock === 0 || isUpdating
  const label = stock === 0 ? "Sold out" : "Add to cart"

  const addToCart = async () => {
    const isAdded = await add({ productId: product._id, variantId: variant._id, quantity })
    if (isAdded) dispatch(setQuickView(null))
    return isAdded
  }

  const buyNow = async () => {
    if (!await addToCart()) return
    dispatch(setCartOpen(false))
    navigate("/checkout")
  }

  return (
    <div className="space-y-6">
      {Object.entries(options).map(([name, values]) => (
        <fieldset key={name}>
          <legend className="mb-3 text-sm font-semibold">{name}</legend>
          <div className="flex flex-wrap gap-2">
            {values.map((value) => {
              const isSoldOut = matchFor(name, value).stock === 0
              return (
                <button
                  key={value} type="button" aria-pressed={attributesOf(variant)[name] === value}
                  className={`option ${isSoldOut ? "text-concrete line-through" : ""}`}
                  aria-label={isSoldOut ? `${value}, sold out` : value} onClick={() => choose(name, value)}
                >
                  {value}
                </button>
              )
            })}
          </div>
        </fieldset>
      ))}

      <StockNote stock={stock} />

      <div ref={anchor}>
        <div className="flex gap-3">
          <Quantity value={quantity} max={maxQuantity} label={product.title} onDecrease={() => setQuantity(quantity - 1)} onIncrease={() => setQuantity(quantity + 1)} />
          <button type="button" className="btn btn-primary flex-1" disabled={isDisabled} onClick={addToCart}>{label}</button>
        </div>
        <button type="button" className="btn btn-outline mt-3 w-full" disabled={isDisabled} onClick={buyNow}>Buy now</button>
      </div>

      {hasBar && <BuyBar anchor={anchor} price={price} label={label} disabled={isDisabled} onClick={addToCart} />}
    </div>
  )
}

export default BuyBox
