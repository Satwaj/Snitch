import { useState } from "react";
import { useAuth } from "../../auth/hook/useAuth";
import { OrderItems, OrderTimeline } from "../../orders/components/OrderParts";
import { useTrackOrderQuery } from "../../orders/services/order.api";
import Field from "../../shared/components/Field";
import { FormError } from "../../shared/components/States";
import { shortDate } from "../../shared/lib/format";

const TrackOrder = () => {
  const { user } = useAuth();
  const [search, setSearch] = useState(null);
  const { currentData: order, error, isFetching, refetch } = useTrackOrderQuery(search, { skip: !search });

  const submit = (event) => {
    event.preventDefault();
    const { orderNumber, email } = Object.fromEntries(new FormData(event.currentTarget));
    if (search?.orderNumber === orderNumber && search?.email === email) refetch();
    else setSearch({ orderNumber, email });
  };

  return (
    <div className="page max-w-3xl">
      <title>Track an order | Snitch</title>
      <h1 className="title">Track an order</h1>
      <form key={user?.email} onSubmit={submit} className="mt-8 grid items-end gap-4 sm:grid-cols-[1fr_1fr_auto]">
        <Field label="Order number" name="orderNumber" required minLength={4} maxLength={30} placeholder="SN-" autoCapitalize="characters" />
        <Field label="Email used for the order" name="email" type="email" required autoComplete="email" defaultValue={user?.email} />
        <button type="submit" className="btn btn-primary" disabled={isFetching}>{isFetching ? "Looking" : "Track"}</button>
      </form>
      <div className="mt-4">{!isFetching && <FormError error={error} />}</div>

      {order && (
        <section key={order.orderNumber} className="mt-10 space-y-8 border border-line bg-white p-6 md:p-8" aria-live="polite">
          <div>
            <h2 className="text-2xl font-bold">{order.orderNumber}</h2>
            <p className="text-concrete">Placed {shortDate(order.createdAt)}, going to {order.destination}</p>
          </div>
          <OrderTimeline order={order} />
          <OrderItems items={order.items} showStatus={new Set(order.items.map((item) => item.status)).size > 1} />
        </section>
      )}
    </div>
  );
};

export default TrackOrder;
