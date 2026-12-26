import { useDispatch, useSelector } from "react-redux"
import { Link } from "react-router"
import Drawer from "../../shared/components/Drawer"
import Rolling from "../../shared/components/Rolling"
import { ErrorState, PageLoader } from "../../shared/components/States"
import { money, plural } from "../../shared/lib/format"
import { setCartOpen } from "../../shared/state/ui.slice"
import { useCart } from "../hook/useCart"
import CartLines from "./CartLines"
import FreeShipping from "./FreeShipping"

const CartDrawer = () => {
  const dispatch = useDispatch()
  const isOpen = useSelector((state) => state.ui.isCartOpen)
  const { cart, isLoading, error, retry } = useCart()
  const close = () => dispatch(setCartOpen(false))
  const isEmpty = cart.items.length === 0

  return (
    <Drawer isOpen={isOpen} onClose={close} title={cart.count > 0 ? `Cart, ${plural(cart.count, "item")}` : "Cart"}>
      <div className="flex-1 overflow-y-auto px-5">
        {isLoading && <PageLoader />}
        {error && <div className="py-5"><ErrorState error={error} onRetry={retry} /></div>}
        {!isLoading && !error && isEmpty && (
          <div className="py-10">
            <p className="text-xl font-bold">Your cart is empty</p>
            <Link to="/menu" className="btn btn-primary mt-5" onClick={close}>Shop everything</Link>
          </div>
        )}
        <CartLines onNavigate={close} />
      </div>
      {!isEmpty && (
        <div className="space-y-4 border-t border-line bg-white p-5">
          <FreeShipping cart={cart} />
          <p className="flex justify-between text-lg font-bold">
            <span>Subtotal</span><span className="overflow-hidden tabular-nums"><Rolling value={money(cart.subtotal, cart.currency)} /></span>
          </p>
          <p className="-mt-2 text-sm text-concrete">
            {cart.shipping > 0 ? `Plus ${money(cart.shipping, cart.currency)} delivery` : "Delivery is free"}
            {cart.savings > 0 && `. You save ${money(cart.savings, cart.currency)}.`}
          </p>
          <div className="grid grid-cols-2 gap-3">
            <Link to="/cart" className="btn btn-outline" onClick={close}>View cart</Link>
            <Link to="/checkout" className="btn btn-primary" onClick={close}>Check out</Link>
          </div>
        </div>
      )}
    </Drawer>
  )
}

export default CartDrawer
