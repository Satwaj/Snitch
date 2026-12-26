import { Link } from "react-router"

const DeliveryReturns = () => (
  <div className="page max-w-3xl">
    <title>Delivery and returns | Snitch</title>
    <h1 className="title">Delivery and returns</h1>
    <div className="mt-8 space-y-8 leading-relaxed">
      <section>
        <h2 className="mb-2 text-xl font-bold">Delivery</h2>
        <p>Any delivery charge is shown at checkout before you pay. When your order ships, its tracking number appears on the <Link className="link" to="/orders">order page</Link>.</p>
      </section>
      <section>
        <h2 className="mb-2 text-xl font-bold">Cancelling</h2>
        <p>You can cancel from the order page until any part of the order has shipped. If you paid online, the refund starts as soon as you cancel.</p>
      </section>
      <section>
        <h2 className="mb-2 text-xl font-bold">Returns</h2>
        <p>Returns are accepted within 14 days of delivery.</p>
      </section>
    </div>
  </div>
)

export default DeliveryReturns
