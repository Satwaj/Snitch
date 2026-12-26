import { Link } from "react-router";
import { EmptyState, ErrorState, PageLoader } from "../../shared/components/States";
import { plural } from "../../shared/lib/format";
import CartLines from "../components/CartLines";
import FreeShipping from "../components/FreeShipping";
import Totals from "../components/Totals";
import { useCart } from "../hook/useCart";

const Cart = () => {
  const { cart, isLoading, error, retry } = useCart();
  const canCheckOut = cart.items.every((item) => item.isAvailable);

  if (isLoading) return <PageLoader />;

  return (
    <div className="page">
      <title>Cart | Snitch</title>
      <h1 className="title">Cart</h1>

      {error && <div className="mt-8"><ErrorState error={error} onRetry={retry} /></div>}
      {!error && cart.items.length === 0 && (
        <div className="mt-8">
          <EmptyState title="Your cart is empty" action={<Link to="/menu" className="btn btn-primary">Shop everything</Link>} />
        </div>
      )}
      {cart.items.length > 0 && (
        <div className="mt-6 grid items-start gap-10 lg:grid-cols-[1fr_380px]">
          <section aria-label={plural(cart.count, "item")}><CartLines /></section>
          <aside className="space-y-6 border border-line bg-white p-6 lg:sticky lg:top-24">
            <FreeShipping cart={cart} />
            <Totals {...cart} />
            {canCheckOut
              ? <Link to="/checkout" className="btn btn-primary w-full">Check out</Link>
              : <button type="button" disabled className="btn btn-primary w-full">Check out</button>}
            {!canCheckOut && <p className="text-sm text-danger">Fix the marked items to check out.</p>}
            <p className="text-sm text-concrete">Coupons are added at checkout.</p>
          </aside>
        </div>
      )}
    </div>
  );
};

export default Cart;
