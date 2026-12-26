import { Link } from "react-router";
import Header from "../../ui/Header";
import { ErrorState } from "../../shared/components/States";
import { ProductFeature, ProductGridSkeleton, ProductRail } from "../components/ProductCard";
import RecentlyViewed from "../components/RecentlyViewed";
import { Looks, ScrollStory } from "../components/ScrollStory";
import { useGetProductsQuery } from "../services/product.api";

const NewIn = () => {
  const { data, error, isLoading, refetch } = useGetProductsQuery({ sort: "newest", limit: 5 });
  if (data?.products.length === 0) return null;

  return (
    <section className="page md:py-24">
      <div className="mb-8 flex items-end justify-between gap-4 md:mb-12">
        <h2 className="text-5xl font-extrabold md:text-7xl">New in</h2>
        <Link to="/menu" className="link shrink-0">See all</Link>
      </div>
      {isLoading && <ProductGridSkeleton count={3} />}
      {error && <ErrorState error={error} onRetry={refetch} />}
      {data && <ProductFeature products={data.products} />}
    </section>
  );
};

/** Only shown once something has really been sold. */
const BestSelling = () => {
  const { data } = useGetProductsQuery({ sort: "popular", limit: 10 });
  const products = data?.products.filter((product) => product.sold > 0) ?? [];
  return products.length > 0 && <ProductRail title="Best selling" products={products} />;
};

const Home = () => (
  <>
    <title>Snitch</title>
    <Header />
    <NewIn />
    <ScrollStory />
    <Looks />
    <BestSelling />
    <RecentlyViewed />
  </>
);

export default Home;
