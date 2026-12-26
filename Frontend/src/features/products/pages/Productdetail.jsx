import { useEffect, useState } from "react";
import { useDispatch } from "react-redux";
import { Link, useLocation, useNavigate, useParams } from "react-router";
import { Share2 } from "lucide-react";
import { useCart } from "../../cart/hook/useCart";
import Quantity from "../../shared/components/Quantity";
import Stars from "../../shared/components/Stars";
import { EmptyState, ErrorState, PageLoader } from "../../shared/components/States";
import { plural } from "../../shared/lib/format";
import { rememberProduct } from "../../shared/lib/recent";
import { setCartOpen, showToast } from "../../shared/state/ui.slice";
import Gallery from "../components/Gallery";
import Price from "../components/Price";
import { ProductRail } from "../components/ProductCard";
import RecentlyViewed from "../components/RecentlyViewed";
import Reviews from "../components/Reviews";
import WishlistButton from "../components/WishlistButton";
import { useGetProductQuery, useGetProductsQuery } from "../services/product.api";

const MAX_QUANTITY = 20;

const attributesOf = (variant) => variant?.attributes || {};

/** { Size: ["S", "M"], Colour: ["Black"] } across all variants. */
const optionsOf = (variants) => {
  const options = {};
  for (const variant of variants) {
    for (const [name, value] of Object.entries(attributesOf(variant))) {
      options[name] ??= [];
      if (!options[name].includes(value)) options[name].push(value);
    }
  }
  return options;
};

/** The variant with this option changed, keeping as many other choices as possible. */
const variantWith = (variants, current, name, value) => {
  const score = (variant) => Object.entries(attributesOf(current))
    .filter(([key, chosen]) => key !== name && attributesOf(variant)[key] === chosen).length + (variant.stock > 0 ? 0.5 : 0);

  return variants
    .filter((variant) => attributesOf(variant)[name] === value)
    .sort((a, b) => score(b) - score(a))[0];
};

const Related = ({ product }) => {
  const { data } = useGetProductsQuery({ category: product.category, limit: 9 });
  const products = data?.products.filter((other) => other._id !== product._id) ?? [];

  return products.length > 0 && (
    <ProductRail title="More like this" products={products} />
  );
};

const ProductView = ({ product, isPreview }) => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { add, isUpdating } = useCart();
  const [variantId, setVariantId] = useState(null);
  const [quantity, setQuantity] = useState(1);

  const { variants } = product;
  const variant = variants.find((option) => option._id === variantId) || variants.find((option) => option.stock > 0) || variants[0];
  const stock = variant?.stock ?? 0;
  const images = variant?.images?.length ? variant.images : product.images.length ? product.images : [{ url: "" }];
  const amount = Math.min(quantity, Math.max(stock, 1));

  const choose = (name, value) => {
    setVariantId(variantWith(variants, variant, name, value)._id);
    setQuantity(1);
  };

  const buyNow = async () => {
    if (await add({ productId: product._id, variantId: variant._id, quantity: amount })) {
      dispatch(setCartOpen(false));
      navigate("/checkout");
    }
  };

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

        <Price
          price={variant?.price?.amount ? variant.price : product.price}
          compareAtAmount={product.compareAtAmount} className="mt-4 text-xl"
        />
        {product.rating?.count > 0 && (
          <a href="#reviews" className="mt-3 inline-flex items-center gap-2 text-sm">
            <Stars value={product.rating.average} /> <span className="link">{plural(product.rating.count, "review")}</span>
          </a>
        )}

        <div className="mt-8 space-y-6">
          {Object.entries(optionsOf(variants)).map(([name, values]) => (
            <fieldset key={name}>
              <legend className="mb-3 text-sm font-semibold">{name}</legend>
              <div className="flex flex-wrap gap-2">
                {values.map((value) => {
                  const match = variantWith(variants, variant, name, value);
                  return (
                    <button
                      key={value} type="button" aria-pressed={attributesOf(variant)[name] === value}
                      className={`option ${match.stock === 0 ? "text-concrete line-through" : ""}`}
                      aria-label={match.stock === 0 ? `${value}, sold out` : value}
                      onClick={() => choose(name, value)}
                    >
                      {value}
                    </button>
                  );
                })}
              </div>
            </fieldset>
          ))}
        </div>

        <p className={`mt-6 text-sm font-semibold ${stock === 0 ? "text-danger" : stock <= 5 ? "text-bronze" : "text-success"}`} aria-live="polite">
          {stock === 0 ? "Sold out" : stock <= 5 ? `Only ${stock} left` : "In stock"}
        </p>

        <div className="mt-4 flex gap-3">
          <Quantity
            value={amount} max={Math.min(stock, MAX_QUANTITY)} label={product.title}
            onDecrease={() => setQuantity(amount - 1)} onIncrease={() => setQuantity(amount + 1)}
          />
          <button
            type="button" className="btn btn-primary flex-1" disabled={stock === 0 || isUpdating || isPreview}
            onClick={() => add({ productId: product._id, variantId: variant._id, quantity: amount })}
          >
            {stock === 0 ? "Sold out" : "Add to cart"}
          </button>
        </div>
        <button type="button" className="btn btn-outline mt-3 w-full" disabled={stock === 0 || isUpdating || isPreview} onClick={buyNow}>
          Buy now
        </button>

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
      <ProductView key={productId} product={product} isPreview={!currentData} />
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
