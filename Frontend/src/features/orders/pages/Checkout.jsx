import { useState } from "react"
import { Link, useNavigate } from "react-router"
import { useAuth } from "../../auth/hook/useAuth"
import Totals from "../../cart/components/Totals"
import { useCart } from "../../cart/hook/useCart"
import { loadRazorpay, openRazorpay } from "../../cart/lib/razorpay"
import Photo from "../../shared/components/Photo"
import { EmptyState, FormError, PageLoader } from "../../shared/components/States"
import { errorMessage, money } from "../../shared/lib/format"
import AddressForm from "../components/AddressForm"
import AddressText from "../components/AddressText"
import { useCreateOrderMutation, usePreviewCouponMutation, useVerifyPaymentMutation } from "../services/order.api"

const Choice = ({ children, ...props }) => (
  <label className="flex cursor-pointer gap-4 border border-line bg-white p-5 transition-colors hover:border-concrete has-checked:border-ink has-checked:ring-1 has-checked:ring-ink">
    <input type="radio" className="mt-0.5 size-5 shrink-0 accent-ink" {...props} />
    <span className="flex-1">{children}</span>
  </label>
)

const Coupon = ({ applied, onApply }) => {
  const [previewCoupon, { isLoading, error, reset }] = usePreviewCouponMutation()

  if (applied) {
    return (
      <p className="flex justify-between text-sm">
        <span>Coupon <strong>{applied.code}</strong> added</span>
        <button type="button" className="link" onClick={() => { reset(); onApply(null) }}>Remove</button>
      </p>
    )
  }

  const submit = async (event) => {
    event.preventDefault()
    try {
      onApply(await previewCoupon(new FormData(event.currentTarget).get("code")).unwrap())
    } catch {
      // Shown under the field
    }
  }

  return (
    <form onSubmit={submit}>
      <div className="flex gap-2">
        <input name="code" required maxLength={30} className="input py-2 uppercase placeholder:normal-case" placeholder="Coupon code" aria-label="Coupon code" />
        <button type="submit" className="btn btn-outline btn-sm" disabled={isLoading}>Apply</button>
      </div>
      {error && <p role="alert" className="mt-2 text-sm text-danger">{errorMessage(error)}</p>}
    </form>
  )
}

const Checkout = () => {
  const navigate = useNavigate()
  const { user } = useAuth()
  const { cart, isLoading } = useCart()
  const [createOrder] = useCreateOrderMutation()
  const [verifyPayment] = useVerifyPaymentMutation()

  const [chosenAddress, setChosenAddress] = useState(null)
  const [isAdding, setIsAdding] = useState(false)
  const [method, setMethod] = useState("razorpay")
  const [coupon, setCoupon] = useState(null)
  // idle, starting, paying (Razorpay is open), confirming
  const [stage, setStage] = useState("idle")
  const [error, setError] = useState(null)

  const { addresses } = user
  const address = addresses.find(({ _id }) => _id === chosenAddress) || addresses.find(({ isDefault }) => isDefault) || addresses[0]
  // The coupon was worked out for one subtotal; if the cart changes it has to be applied again
  const activeCoupon = coupon?.subtotal === cart.subtotal ? coupon : null
  const totals = activeCoupon ? { ...cart, ...activeCoupon, couponCode: activeCoupon.code } : cart

  const placeOrder = async () => {
    setError(null)
    setStage("starting")
    try {
      // Loaded before the order exists, so a blocked script never leaves an unpaid order behind
      const Razorpay = method === "razorpay" ? await loadRazorpay() : null
      const { order, razorpay } = await createOrder({
        addressId: address._id, paymentMethod: method, couponCode: activeCoupon?.code,
      }).unwrap()

      if (razorpay) {
        setStage("paying")
        const { response, failure } = await openRazorpay(Razorpay, { razorpay, order, user, phone: address.phone })
        if (!response) {
          throw new Error(failure
            ? `Payment did not go through: ${failure} Your cart is unchanged, so you can try again.`
            : "Payment was not completed. Your cart is unchanged.")
        }

        setStage("confirming")
        try {
          await verifyPayment(response).unwrap()
        } catch {
          // The money may have left their account, so this must not read like "try again"
          throw new Error(`We could not confirm your payment yet. Please do not pay again. Check your orders in a few minutes for ${order.orderNumber}.`)
        }
      }
      navigate(`/order-success/${order._id}`, { replace: true })
    } catch (problem) {
      setError(problem)
      setStage("idle")
    }
  }

  if (isLoading) return <PageLoader />
  if (cart.items.length === 0 && stage === "idle") {
    return (
      <div className="page">
        <title>Checkout | Snitch</title>
        {error && <div className="mb-6"><FormError error={error} /></div>}
        <EmptyState title="Your cart is empty" action={<Link to="/menu" className="btn btn-primary">Shop everything</Link>} />
      </div>
    )
  }

  const isBusy = stage !== "idle"
  const isBlocked = cart.items.some((item) => !item.isAvailable)
  const showForm = isAdding || addresses.length === 0

  return (
    <div className="page">
      <title>Checkout | Snitch</title>
      <h1 className="title">Checkout</h1>

      <div className="mt-8 grid items-start gap-10 lg:grid-cols-[1fr_400px]">
        <div className="space-y-12">
          <section>
            <h2 className="mb-4 text-xl font-bold">Delivery address</h2>
            {showForm ? (
              <AddressForm
                onCancel={addresses.length > 0 ? () => setIsAdding(false) : undefined}
                onSaved={(id) => { setChosenAddress(id); setIsAdding(false) }}
              />
            ) : (
              <div className="space-y-3">
                {addresses.map((option) => (
                  <Choice key={option._id} name="address" checked={option._id === address._id} disabled={isBusy} onChange={() => setChosenAddress(option._id)}>
                    <AddressText address={option} />
                  </Choice>
                ))}
                <button type="button" className="btn btn-outline btn-sm" disabled={isBusy} onClick={() => setIsAdding(true)}>Add another address</button>
              </div>
            )}
          </section>

          <section>
            <h2 className="mb-4 text-xl font-bold">Payment</h2>
            <div className="space-y-3">
              <Choice name="method" checked={method === "razorpay"} disabled={isBusy} onChange={() => setMethod("razorpay")}>
                <span className="block font-semibold">Pay online</span>
                <span className="text-sm text-concrete">Card, UPI, net banking or wallet, through Razorpay</span>
              </Choice>
              {cart.currency === "INR" && (
                <Choice name="method" checked={method === "cod"} disabled={isBusy} onChange={() => setMethod("cod")}>
                  <span className="block font-semibold">Cash on delivery</span>
                  <span className="text-sm text-concrete">Pay when your order arrives</span>
                </Choice>
              )}
            </div>
          </section>
        </div>

        <aside className="space-y-6 border border-line bg-white p-6 lg:sticky lg:top-24">
          <ul className="max-h-72 space-y-4 overflow-y-auto">
            {cart.items.map((item) => (
              <li key={item.variant._id} className="flex gap-4 text-sm">
                <span className="block h-18 w-14 shrink-0 bg-line"><Photo src={item.image} alt="" sizes="56px" /></span>
                <span className="flex-1">
                  <span className="block font-medium">{item.product.title}</span>
                  <span className="text-concrete">{[...Object.values(item.variant.attributes), `Quantity ${item.quantity}`].join(", ")}</span>
                </span>
                <span className="tabular-nums">{money(item.lineTotal, cart.currency)}</span>
              </li>
            ))}
          </ul>
          <Coupon applied={activeCoupon} onApply={setCoupon} />
          <Totals {...totals} />
          <FormError error={error} />
          {isBlocked && <p className="text-sm text-danger">Something in your cart sold out. <Link to="/cart" className="link">Review your cart</Link></p>}
          <button type="button" className="btn btn-primary w-full" disabled={isBusy || showForm || isBlocked} onClick={placeOrder}>
            {stage === "starting" && "Starting"}
            {stage === "paying" && "Waiting for payment"}
            {stage === "confirming" && "Confirming payment"}
            {stage === "idle" && (method === "cod" ? "Place order" : `Pay ${money(totals.total, cart.currency)}`)}
          </button>
          {showForm && <p className="text-sm text-concrete">Save a delivery address to continue.</p>}
        </aside>
      </div>
    </div>
  )
}

export default Checkout
