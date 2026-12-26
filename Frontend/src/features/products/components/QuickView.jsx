import { useEffect, useRef, useState } from "react"
import { useDispatch, useSelector } from "react-redux"
import { Link } from "react-router"
import { X } from "lucide-react"
import Photo from "../../shared/components/Photo"
import { setQuickView } from "../../shared/state/ui.slice"
import { useVariant } from "../hooks/useVariant"
import { useGetProductQuery } from "../services/product.api"
import BuyBox from "./BuyBox"
import Price from "./Price"

const Content = ({ card, onClose }) => {
  // The card is enough to start with; stock and description arrive a moment later
  const { data: product = card } = useGetProductQuery(card._id)
  const choice = useVariant(product)
  const price = choice.variant?.price?.amount ? choice.variant.price : product.price

  return (
    <div className="grid max-h-[88dvh] overflow-y-auto sm:grid-cols-2">
      <div className="max-h-[42dvh] bg-line sm:max-h-none">
        <Photo src={(choice.variant?.images?.[0] || product.images[0])?.url} alt={product.title} sizes="(min-width: 640px) 28rem, 100vw" className="sm:absolute sm:inset-y-0 sm:left-0 sm:w-1/2" />
      </div>
      <div className="p-6 md:p-9">
        <h2 className="pr-10 text-2xl font-extrabold md:text-3xl">{product.title}</h2>
        <Price price={price} compareAtAmount={product.compareAtAmount} className="mt-3 mb-6 text-lg" />
        <BuyBox product={product} choice={choice} price={price} />
        {product.description && <p className="mt-6 line-clamp-3 text-sm leading-relaxed text-concrete">{product.description}</p>}
        <Link to={`/product/${product._id}`} state={{ product: card }} className="link mt-4 inline-block text-sm" onClick={onClose}>See full details</Link>
      </div>
    </div>
  )
}

const QuickView = () => {
  const dispatch = useDispatch()
  const dialog = useRef(null)
  const card = useSelector((state) => state.ui.quickView)
  // Remembered so the product is still there while the window fades out
  const [shown, setShown] = useState(null)
  if (card && card !== shown) setShown(card)
  const close = () => dispatch(setQuickView(null))

  useEffect(() => {
    if (card && !dialog.current.open) dialog.current.showModal()
    if (!card && dialog.current.open) dialog.current.close()
  }, [card])

  return (
    <dialog
      ref={dialog} aria-label="Quick view" onClose={close} onClick={(event) => event.target === dialog.current && close()}
      className="m-auto w-[calc(100%-2rem)] max-w-4xl overflow-hidden bg-paper text-ink opacity-0 transition-all transition-discrete duration-350 ease-out-soft translate-y-6 open:translate-y-0 open:opacity-100 starting:open:translate-y-6 starting:open:opacity-0 backdrop:bg-night/60 backdrop:opacity-0 backdrop:transition-all backdrop:transition-discrete backdrop:duration-350 open:backdrop:opacity-100 starting:open:backdrop:opacity-0"
    >
      {shown && <Content key={shown._id} card={shown} onClose={close} />}
      <button type="button" className="icon-btn absolute top-3 right-3 rounded-full bg-white" aria-label="Close" onClick={close}><X size={20} /></button>
    </dialog>
  )
}

export default QuickView
