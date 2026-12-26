import { Link, useParams } from "react-router";
import * as m from "framer-motion/m";
import { ErrorState, PageLoader } from "../../shared/components/States";
import AddressText from "../../orders/components/AddressText";
import { OrderItems } from "../../orders/components/OrderParts";
import { useGetOrderQuery } from "../../orders/services/order.api";
import Totals from "../components/Totals";

const draw = (delay, duration) => ({
  initial: { pathLength: 0 }, animate: { pathLength: 1 }, transition: { delay, duration, ease: "easeInOut" },
});

const OrderSuccess = () => {
  const { orderId } = useParams();
  const { data: order, error, refetch } = useGetOrderQuery(orderId);

  if (error) return <div className="page"><ErrorState error={error} onRetry={refetch} /></div>;
  if (!order) return <PageLoader />;

  // The last piece can sell while a payment is going through
  const isCancelled = order.status === "cancelled";

  return (
    <div className="page">
      <title>{`${isCancelled ? "Order cancelled" : "Order placed"} | Snitch`}</title>
      {!isCancelled && (
        <svg viewBox="0 0 64 64" className="mb-6 size-20" fill="none" stroke="var(--color-amber)" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <m.circle cx="32" cy="32" r="28" {...draw(0, 0.7)} />
          <m.path d="M20 33 L29 42 L45 24" {...draw(0.55, 0.35)} />
        </svg>
      )}
      <h1 className="text-4xl font-extrabold md:text-6xl">{isCancelled ? "This sold out while you were paying" : "Your order is placed"}</h1>
      <p className="mt-4 max-w-prose text-lg text-concrete">
        {isCancelled
          ? "We cancelled the order and your payment is being refunded."
          : <>Your order number is <strong className="text-ink">{order.orderNumber}</strong>. You can follow it from your orders page at any time.</>}
      </p>
      <div className="mt-6 flex flex-wrap gap-3">
        <Link to={`/orders/${order._id}`} className="btn btn-primary">View order</Link>
        <Link to="/menu" className="btn btn-outline">Keep shopping</Link>
      </div>

      <div className="mt-12 grid items-start gap-10 lg:grid-cols-[1fr_380px]">
        <OrderItems items={order.items} />
        <aside className="space-y-6 border border-line bg-white p-6">
          <Totals {...order} />
          <div className="border-t border-line pt-5"><AddressText address={order.address} /></div>
        </aside>
      </div>
    </div>
  );
};

export default OrderSuccess;
