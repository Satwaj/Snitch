import { useAddAddressMutation, useUpdateAddressMutation } from "../../auth/services/auth.api"
import { useAuth } from "../../auth/hook/useAuth"
import Field from "../../shared/components/Field"
import { FormError } from "../../shared/components/States"

/** Creates an address, or edits `address` when given. Calls onSaved with the id. */
const AddressForm = ({ address, onSaved, onCancel }) => {
  const { user } = useAuth()
  const [addAddress, adding] = useAddAddressMutation()
  const [updateAddress, updating] = useUpdateAddressMutation()

  const submit = async (event) => {
    event.preventDefault()
    const body = Object.fromEntries(new FormData(event.currentTarget))
    body.isDefault = body.isDefault === "on"
    try {
      if (address) await updateAddress({ id: address._id, ...body }).unwrap()
      const id = address?._id ?? (await addAddress(body).unwrap()).addressId
      onSaved(id)
    } catch {
      // Shown above the buttons
    }
  }

  return (
    <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
      <Field label="Full name" name="fullname" autoComplete="name" required maxLength={80} defaultValue={address?.fullname ?? user?.fullname} />
      <Field label="Phone" name="phone" type="tel" autoComplete="tel" required pattern="\+?[0-9]{10,15}" title="10 to 15 digits, no spaces" defaultValue={address?.phone ?? user?.contact} />
      <Field className="sm:col-span-2" label="House, building and street" name="line1" autoComplete="address-line1" required maxLength={200} defaultValue={address?.line1} />
      <Field className="sm:col-span-2" label="Area or landmark (optional)" name="line2" autoComplete="address-line2" maxLength={200} defaultValue={address?.line2} />
      <Field label="PIN code" name="postalCode" autoComplete="postal-code" required pattern="[A-Za-z0-9 \-]{3,10}" defaultValue={address?.postalCode} />
      <Field label="City" name="city" autoComplete="address-level2" required maxLength={120} defaultValue={address?.city} />
      <Field label="State" name="state" autoComplete="address-level1" required maxLength={120} defaultValue={address?.state} />
      <Field label="Country" name="country" autoComplete="country-name" required maxLength={60} defaultValue={address?.country ?? "India"} />
      <label className="flex min-h-11 items-center gap-3 text-sm sm:col-span-2">
        <input type="checkbox" name="isDefault" className="size-5 accent-ink" defaultChecked={address?.isDefault} /> Use as my default address
      </label>
      <div className="sm:col-span-2"><FormError error={adding.error || updating.error} /></div>
      <div className="flex gap-3 sm:col-span-2">
        <button type="submit" className="btn btn-primary" disabled={adding.isLoading || updating.isLoading}>Save address</button>
        {onCancel && <button type="button" className="btn btn-outline" onClick={onCancel}>Cancel</button>}
      </div>
    </form>
  )
}

export default AddressForm
