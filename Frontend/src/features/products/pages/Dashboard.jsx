import { Link, useSearchParams } from "react-router";
import { useAuth } from "../../auth/hook/useAuth";
import Coupons from "../../seller/components/Coupons";
import Overview from "../../seller/components/Overview";
import ProductList from "../../seller/components/ProductList";
import SalesOrders from "../../seller/components/SalesOrders";
import Sellers from "../../seller/components/Sellers";

const NOTICES = {
  pending: "Your seller account is waiting for approval. You can add products now; they appear in the shop once you are approved.",
  blocked: "Your seller account is blocked. Your products are not in the shop and cannot be changed. You can still ship existing orders.",
};

const TABS = { Overview, Orders: SalesOrders, Products: ProductList };

const Dashboard = () => {
  const { user } = useAuth();
  const [params] = useSearchParams();
  const isAdmin = user.role === "admin";
  const tabs = isAdmin ? { ...TABS, Sellers, Coupons } : TABS;
  const current = Object.hasOwn(tabs, params.get("tab")) ? params.get("tab") : "Overview";
  const Current = tabs[current];

  return (
    <div className="page">
      <title>{`${current} | Snitch`}</title>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="title">{isAdmin ? "Admin dashboard" : "Seller dashboard"}</h1>
        {user.sellerStatus !== "blocked" && <Link to="/seller/create-product" className="btn btn-primary">Add a product</Link>}
      </div>
      {NOTICES[user.sellerStatus] && <p role="status" className="mt-6 bg-sand p-4 font-medium text-night">{NOTICES[user.sellerStatus]}</p>}
      <nav aria-label="Dashboard" className="no-scrollbar my-8 flex gap-6 overflow-x-auto border-b border-line">
        {Object.keys(tabs).map((name) => (
          <Link
            key={name} to={`?tab=${name}`} aria-current={name === current ? "page" : undefined}
            className="-mb-px border-b-2 border-transparent py-3 font-semibold text-concrete transition-colors hover:text-ink aria-[current=page]:border-ink aria-[current=page]:text-ink"
          >
            {name}
          </Link>
        ))}
      </nav>
      <Current />
    </div>
  );
};

export default Dashboard;
