import { useState } from "react"
import { useDispatch } from "react-redux"
import { useCreateCouponMutation, useGetCouponsQuery, useSetCouponActiveMutation } from "../../orders/services/order.api"
import Field from "../../shared/components/Field"
import { ErrorState, FormError, PageLoader } from "../../shared/components/States"
import { errorMessage, money, shortDate } from "../../shared/lib/format"
import { showToast } from "../../shared/state/ui.slice"

const describe = (coupon) => [
  coupon.type === "percent" ? `${coupon.value}% off` : `${money(coupon.value)} off`,
  coupon.maxDiscount && `up to ${money(coupon.maxDiscount)}`,
  coupon.minSubtotal > 0 && `orders from ${money(coupon.minSubtotal)}`,
  coupon.expiresAt && `until ${shortDate(coupon.expiresAt)}`,
].filter(Boolean).join(", ")

const Coupons = () => {
  const dispatch = useDispatch()
  const { data, error, refetch } = useGetCouponsQuery()
  const [createCoupon, creating] = useCreateCouponMutation()
  const [setActive, { isLoading: isToggling }] = useSetCouponActiveMutation()
  const [type, setType] = useState("percent")

  const submit = async (event) => {
    event.preventDefault()
    const form = event.currentTarget
    const body = Object.fromEntries(new FormData(form))
    // Valid through the end of the chosen day in the admin's own time zone
    if (body.expiresAt) body.expiresAt = new Date(`${body.expiresAt}T23:59:59`).toISOString()
    try {
      const { coupon } = await createCoupon(body).unwrap()
      form.reset()
      setType("percent")
      dispatch(showToast(`${coupon.code} created`))
    } catch {
      // Shown in the form
    }
  }

  const toggle = async (coupon) => {
    try {
      await setActive({ id: coupon._id, active: !coupon.active }).unwrap()
    } catch (problem) {
      dispatch(showToast(errorMessage(problem), "error"))
    }
  }

  return (
    <div className="grid items-start gap-10 lg:grid-cols-[360px_1fr]">
      <form onSubmit={submit} className="space-y-4 border border-line bg-white p-6">
        <h2 className="text-xl font-bold">New coupon</h2>
        <Field label="Code" name="code" required pattern="[A-Za-z0-9]{3,20}" title="3 to 20 letters and numbers" autoCapitalize="characters" />
        <div className="grid grid-cols-2 gap-4">
          <Field label="Type" name="type" as="select" value={type} onChange={(event) => setType(event.target.value)}>
            <option value="percent">Percent</option>
            <option value="flat">Fixed amount</option>
          </Field>
          <Field label={type === "percent" ? "Percent off" : "INR off"} name="value" type="number" min="1" max={type === "percent" ? 90 : undefined} required />
          <Field label="Minimum order" name="minSubtotal" type="number" min="0" required={type === "flat"} />
          {type === "percent" && <Field label="Most it can take off" name="maxDiscount" type="number" min="1" />}
          <Field label="Times it can be used" name="usageLimit" type="number" min="1" />
          <Field label="Last day" name="expiresAt" type="date" />
        </div>
        <p className="text-sm text-concrete">Each customer can use a coupon once.</p>
        <FormError error={creating.error} />
        <button type="submit" className="btn btn-primary w-full" disabled={creating.isLoading}>Create coupon</button>
      </form>

      <div>
        {error && <ErrorState error={error} onRetry={refetch} />}
        {!data && !error && <PageLoader />}
        {data?.length === 0 && <p className="text-concrete">No coupons yet.</p>}
        <ul className="divide-y divide-line border-line bg-white not-empty:border">
          {data?.map((coupon) => (
            <li key={coupon._id} className="flex flex-wrap items-center gap-x-6 gap-y-2 p-5">
              <div className="min-w-48 flex-1">
                <p className={`font-bold ${coupon.active ? "" : "text-concrete line-through"}`}>{coupon.code}</p>
                <p className="text-sm text-concrete">{describe(coupon)}</p>
              </div>
              <span className="text-sm">Used {coupon.usedCount}{coupon.usageLimit ? ` of ${coupon.usageLimit}` : ""}</span>
              <button type="button" className="btn btn-outline btn-sm" disabled={isToggling} onClick={() => toggle(coupon)}>
                {coupon.active ? "Turn off" : "Turn on"}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}

export default Coupons
