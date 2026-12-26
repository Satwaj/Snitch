import { useState } from "react";
import { useSearchParams } from "react-router";
import { SlidersHorizontal } from "lucide-react";
import Drawer from "../../shared/components/Drawer";
import Pager from "../../shared/components/Pager";
import { EmptyState, ErrorState } from "../../shared/components/States";
import { CATEGORIES, SORTS } from "../../shared/lib/constants";
import { plural } from "../../shared/lib/format";
import { ProductGrid, ProductGridSkeleton } from "../components/ProductCard";
import { useGetProductsQuery } from "../services/product.api";

const CLOTHING_SIZES = ["XS", "S", "M", "L", "XL", "XXL"];
const SHOE_SIZES = ["6", "7", "8", "9", "10", "11"];

const Filters = ({ filters, onChange }) => {
  const sizes = filters.category === "Footwear" ? SHOE_SIZES : filters.category === "Accessories" ? [] : CLOTHING_SIZES;

  return (
    <div className="space-y-8">
      {sizes.length > 0 && (
        <fieldset>
          <legend className="mb-3 font-semibold">Size</legend>
          <div className="flex flex-wrap gap-2">
            {sizes.map((size) => (
              <button
                key={size} type="button" className="option" aria-pressed={filters.size === size}
                onClick={() => onChange({ size: filters.size === size ? "" : size })}
              >
                {size}
              </button>
            ))}
          </div>
        </fieldset>
      )}

      {/* Remounts when the address changes, so Back and Clear also reset what is typed */}
      <form
        key={`${filters.minPrice}-${filters.maxPrice}`}
        onSubmit={(event) => {
          event.preventDefault();
          const form = new FormData(event.currentTarget);
          onChange({ minPrice: form.get("minPrice"), maxPrice: form.get("maxPrice") });
        }}
      >
        <fieldset>
          <legend className="mb-3 font-semibold">Price</legend>
          <div className="flex items-center gap-2">
            <input className="input" name="minPrice" type="number" min="0" inputMode="numeric" placeholder="From" aria-label="Lowest price" defaultValue={filters.minPrice} />
            <input className="input" name="maxPrice" type="number" min="0" inputMode="numeric" placeholder="To" aria-label="Highest price" defaultValue={filters.maxPrice} />
          </div>
          <button type="submit" className="btn btn-outline btn-sm mt-3 w-full">Apply price</button>
        </fieldset>
      </form>

      <label className="flex min-h-11 items-center gap-3 font-medium">
        <input
          type="checkbox" className="size-5 accent-ink" checked={filters.inStock === "true"}
          onChange={(event) => onChange({ inStock: event.target.checked ? "true" : "" })}
        />
        In stock only
      </label>
    </div>
  );
};

/** All filters live in the address, so results can be shared, bookmarked and reached with Back. */
const Menu = () => {
  const [params, setParams] = useSearchParams();
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const filters = Object.fromEntries(
    ["q", "category", "size", "minPrice", "maxPrice", "inStock", "sort"].map((name) => [name, params.get(name) || ""]),
  );
  const page = Math.max(1, Number(params.get("page")) || 1);
  const { data, currentData, error, isFetching, refetch } = useGetProductsQuery({ ...filters, page, limit: 24 });

  const update = (changes) => {
    const next = new URLSearchParams(params);
    next.delete("page");
    for (const [name, value] of Object.entries(changes)) {
      if (value) next.set(name, value);
      else next.delete(name);
    }
    setParams(next, { preventScrollReset: !changes.page });
  };

  const active = ["size", "minPrice", "maxPrice", "inStock"].filter((name) => filters[name]);
  const title = filters.q ? `Results for “${filters.q}”` : filters.category || "Everything";
  const clear = () => update({ size: "", minPrice: "", maxPrice: "", inStock: "" });

  return (
    <div className="page">
      <title>{`${title} | Snitch`}</title>
      <h1 className="text-4xl font-extrabold md:text-6xl">{title}</h1>

      <div className="no-scrollbar -mx-5 mt-8 flex gap-2 overflow-x-auto px-5 md:mx-0 md:px-0" role="group" aria-label="Category">
        {["", ...CATEGORIES].map((category) => (
          <button
            key={category} type="button" className="option shrink-0" aria-pressed={filters.category === category}
            onClick={() => update({ category, size: "" })}
          >
            {category || "All"}
          </button>
        ))}
      </div>

      <div className="mt-6 flex items-center justify-between gap-4 border-b border-line pb-4">
        <p className="text-sm text-concrete" role="status">{data ? plural(data.total, "product") : "Loading"}</p>
        <div className="flex items-center gap-2">
          <button type="button" className="btn btn-outline btn-sm lg:hidden" onClick={() => setIsFilterOpen(true)}>
            <SlidersHorizontal size={16} /> Filter{active.length > 0 && ` (${active.length})`}
          </button>
          <select className="input w-auto py-2 text-sm" aria-label="Sort by" value={filters.sort || "newest"} onChange={(event) => update({ sort: event.target.value })}>
            {Object.entries(SORTS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </div>
      </div>

      <div className="mt-8 grid gap-10 lg:grid-cols-[220px_1fr]">
        <aside className="hidden lg:block">
          <Filters filters={filters} onChange={update} />
          {active.length > 0 && <button type="button" className="link mt-6 text-sm" onClick={clear}>Clear filters</button>}
        </aside>

        <div>
          {error && !currentData && <ErrorState error={error} onRetry={refetch} />}
          {!data && !error && <ProductGridSkeleton />}
          {data && !error && data.products.length === 0 && (
            <EmptyState title="Nothing matches" action={<button type="button" className="btn btn-primary" onClick={() => setParams({})}>Show everything</button>}>
              Try fewer filters or a shorter search.
            </EmptyState>
          )}
          {data && !error && (
            <div className={`transition-opacity duration-300 ${isFetching ? "opacity-50" : ""}`}>
              <ProductGrid products={data.products} />
              <Pager page={page} pages={data.pages} onChange={(next) => update({ page: String(next) })} />
            </div>
          )}
        </div>
      </div>

      <Drawer isOpen={isFilterOpen} onClose={() => setIsFilterOpen(false)} title="Filter">
        <div className="flex-1 overflow-y-auto p-5"><Filters filters={filters} onChange={update} /></div>
        <div className="flex gap-3 border-t border-line p-5">
          <button type="button" className="btn btn-outline flex-1" onClick={clear}>Clear</button>
          <button type="button" className="btn btn-primary flex-1" onClick={() => setIsFilterOpen(false)}>
            Show {data ? plural(data.total, "product") : "results"}
          </button>
        </div>
      </Drawer>
    </div>
  );
};

export default Menu;
