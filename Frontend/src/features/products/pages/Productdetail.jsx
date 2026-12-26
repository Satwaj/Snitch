import { useEffect } from "react";
import { useDispatch } from "react-redux";
import { Link, useLocation, useParams } from "react-router";
import { Share2 } from "lucide-react";
import Stars from "../../shared/components/Stars";
import { EmptyState, ErrorState, PageLoader } from "../../shared/components/States";
import { plural } from "../../shared/lib/format";
import { rememberProduct } from "../../shared/lib/recent";
import { showToast } from "../../shared/state/ui.slice";
import BuyBox from "../components/BuyBox";
import Gallery from "../components/Gallery";
import Price from "../components/Price";
import { ProductRail } from "../components/ProductCard";
import RecentlyViewed from "../components/RecentlyViewed";
import Reviews from "../components/Reviews";
import WishlistButton from "../components/WishlistButton";
import { useVariant } from "../hooks/useVariant";
import { useGetProductQuery, useGetProductsQuery } from "../services/product.api";

const Related = ({ product }) => {
  const { data } = useGetProductsQuery({ category: product.category, limit: 9 });
  const products = data?.products.filter((other) => other._id !== product._id) ?? [];

  return products.length > 0 && (
    <ProductRail title="More like this" products={products} />
  );
};

const ProductView = ({ product }) => {
  const dispatch = useDispatch();
  const choice = useVariant(product);
  const { variant } = choice;
  const price = variant?.price?.amount ? variant.price : product.price;
  const images = variant?.images?.length ? variant.images : product.images.length ? product.images : [{ url: "" }];

  const share = async () => {
    try {
      if (navigator.share) await navigator.share({ title: product.title, url: location.href });
      else {
        await navigator.clipboard.writeText(location.href);
        dispatch(showToast("Link copied"));
      }
    } catch {
      // Closing the share sheet also ends up here
    }
  };

  return (
    <div className="page grid gap-8 lg:grid-cols-[1.35fr_1fr] lg:gap-14">
      <Gallery key={images[0].url} images={images} title={product.title} path={`/product/${product._id}`} />

      <div className="lg:sticky lg:top-24 lg:self-start">
        {product.category && <Link to={`/menu?category=${product.category}`} className="link text-sm">{product.category}</Link>}
        <div className="mt-3 flex items-start justify-between gap-4">
          <h1 className="text-4xl font-extrabold md:text-6xl">{product.title}</h1>
          <div className="flex shrink-0">
            <WishlistButton product={product} />
            <button type="button" className="icon-btn" aria-label="Share" onClick={share}><Share2 size={20} /></button>
          </div>
        </div>

        <Price price={price} compareAtAmount={product.compareAtAmount} className="mt-4 text-xl" />
        {product.rating?.count > 0 && (
          <a href="#reviews" className="mt-3 inline-flex items-center gap-2 text-sm">
            <Stars value={product.rating.average} /> <span className="link">{plural(product.rating.count, "review")}</span>
          </a>
        )}

        <div className="mt-8"><BuyBox product={product} choice={choice} price={price} hasBar /></div>

        {product.description
          ? <p className="mt-8 leading-relaxed whitespace-pre-line">{product.description}</p>
          : <div className="skeleton mt-8 h-20" />}
        <p className="mt-6 border-t border-line pt-6 text-sm text-concrete">
          Returns within 14 days of delivery. <Link to="/delivery-and-returns" className="link">Delivery and returns</Link>
        </p>
      </div>
    </div>
  );
};

const ProductDetail = () => {
  const { productId } = useParams();
  const { state } = useLocation();
  const { currentData, error, refetch } = useGetProductQuery(productId);
  // The card already had the photo, title and price, so the page can appear before the request finishes
  const product = currentData || (state?.product?._id === productId ? state.product : null);

  useEffect(() => {
    if (currentData) rememberProduct(currentData);
  }, [currentData]);

  if (error?.status === 404 || error?.status === 400) {
    return (
      <div className="page">
        <title>Product not found | Snitch</title>
        <EmptyState title="This product is no longer available" action={<Link to="/menu" className="btn btn-primary">Shop everything</Link>} />
      </div>
    );
  }
  if (error && !product) return <div className="page"><ErrorState error={error} onRetry={refetch} /></div>;
  if (!product) return <PageLoader />;

  return (
    <>
      <title>{`${product.title} | Snitch`}</title>
      <ProductView key={productId} product={product} />
      {currentData && (
        <>
          <Reviews key={`reviews-${productId}`} product={currentData} />
          <Related product={currentData} />
          <RecentlyViewed key={`recent-${productId}`} exceptId={productId} />
        </>
      )}
    </>
  );
};

export default ProductDetail;
