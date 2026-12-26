const AddressText = ({ address }) => (
  <address className="text-sm leading-relaxed not-italic">
    <strong className="font-semibold">{address.fullname}</strong><br />
    {[address.line1, address.line2].filter(Boolean).join(", ")}<br />
    {address.city}, {address.state} {address.postalCode}<br />
    {address.country}<br />
    {address.phone}
  </address>
)

export default AddressText
