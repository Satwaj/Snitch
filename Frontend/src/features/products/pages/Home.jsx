import { useState } from "react";
import { Link } from "react-router";
import Header from "../../ui/Header";
import { EmptyState, ErrorState } from "../../shared/components/States";
import { CATEGORIES } from "../../shared/lib/constants";
import { ProductGrid, ProductGridSkeleton } from "../components/ProductCard";
import RecentlyViewed from "../components/RecentlyViewed";
import { useGetProductsQuery } from "../services/product.api";

const PER_CATEGORY = 8;

const Shop = () => {
  const [chosen, setChosen] = useState("All");
  const { data, error, refetch } = useGetProductsQuery({ sort: "newest", limit: 60 });
  const products = data?.products ?? [];

  const groups = [
    ...CATEGORIES.map((category) => ({
      title: category, link: `/menu?category=${category}`, products: products.filter((product) => product.category === category),
    })),
    // Products nobody has sorted yet still have to be findable
    { title: "More", link: "/menu", products: products.filter((product) => !CATEGORIES.includes(product.category)) },
  ].filter((group) => group.products.length > 0);

  const current = groups.some((group) => group.title === chosen) ? chosen : "All";

  return (
    <div id="shop" className="page scroll-mt-16">
      {groups.length > 1 && (
        <div className="no-scrollbar -mx-5 mb-12 flex gap-2 overflow-x-auto px-5 md:mx-0 md:px-0" role="group" aria-label="Category">
          {["All", ...groups.map((group) => group.title)].map((title) => (
            <button key={title} type="button" className="option shrink-0 rounded-full px-6" aria-pressed={current === title} onClick={() => setChosen(title)}>
              {title}
            </button>
          ))}
        </div>
      )}

      {error && !data && <ErrorState error={error} onRetry={refetch} />}
      {!data && !error && <ProductGridSkeleton />}
      {data && groups.length === 0 && <EmptyState title="New products are on their way" />}

      <div className="space-y-20 md:space-y-28">
        {groups.filter((group) => current === "All" || group.title === current).map((group) => (
          <section key={group.title}>
            <div className="mb-7 flex items-end justify-between gap-4">
              <h2 className="title">{group.title}</h2>
              <Link to={group.link} className="link shrink-0 text-sm">See all</Link>
            </div>
            <ProductGrid products={group.products.slice(0, PER_CATEGORY)} className="lg:grid-cols-4" />
          </section>
        ))}
      </div>
    </div>
  );
};

const PHRASES = ["Designed for the modern nomad", "Bespoke silhouettes", "Architectural proportions"];

const Marquee = () => (
  <div className="overflow-hidden bg-coal py-6 text-snow" aria-hidden="true">
    <div className="animate-marquee flex [animation-duration:80s] w-max">
      {/* Enough copies to fill a very wide screen while half of them scroll by */}
      {[0, 1, 2, 3, 4, 5, 6, 7].map((copy) => PHRASES.map((phrase) => (
        <span key={`${copy}-${phrase}`} className="flex items-center font-display text-xl font-bold whitespace-nowrap md:text-2xl">
          <span className="px-8">{phrase}</span><span className="size-2 rounded-full bg-sand" />
        </span>
      )))}
    </div>
  </div>
);

const Story = () => (
  <section id="story" className="page grid scroll-mt-16 items-center gap-8 md:py-24 lg:grid-cols-[1.4fr_1fr] lg:gap-16">
    <div className="overflow-hidden">
      <img
        src="/snitch_editorial_warm.webp" alt="A woman in a linen blazer in a sunlit room" width="1024" height="1024" loading="lazy"
        className="aspect-4/5 w-full object-cover object-[50%_20%] transition-[scale] duration-1200 ease-out-soft hover:scale-103 md:aspect-16/10"
      />
    </div>
    <div>
      <h2 className="title">Designed for the modern nomad</h2>
      <p className="mt-5 max-w-md leading-relaxed text-concrete">
        Our pieces are crafted to transition seamlessly between environments. We prioritize architectural silhouettes and
        technical fabrics that provide both comfort and a sharp aesthetic edge.
      </p>
      <Link to="/menu" className="btn btn-primary mt-8">Shop everything</Link>
    </div>
  </section>
);

const Home = () => (
  <>
    <title>Snitch</title>
    <Header />
    <Shop />
    <Marquee />
    <Story />
    <RecentlyViewed />
  </>
);

export default Home;
