import { useRef } from "react"
import { Link, useViewTransitionState } from "react-router"
import * as m from "framer-motion/m"
import { ArrowLeft, ArrowRight } from "lucide-react"
import { useCart } from "../../cart/hook/useCart"
import Photo from "../../shared/components/Photo"
import { priceFrom } from "../../shared/lib/format"
import Price from "./Price"
import WishlistButton from "./WishlistButton"

const optionName = (variant) => Object.values(variant.attributes || {}).join(" / ") || "Add to cart"

const Badge = ({ children }) => (
  <span className="absolute top-3 left-3 rounded-full bg-amber px-3 py-1 font-display text-sm font-bold text-ink">{children}</span>
)

/** `fill` makes the photo take all the height its grid cell offers (used by the large tile). */
const ProductCard = ({ product, index = 0, sizes = "(min-width: 1024px) 25vw, 50vw", fill = false, className = "" }) => {
  const { add, isUpdating } = useCart()
  const path = `/product/${product._id}`
  const isOpening = useViewTransitionState(path)
  const inStock = product.variants.filter((variant) => variant.stock > 0)
  const [front, back] = product.images
  const { price, isRange } = priceFrom(product)
  const reduction = Math.round((1 - price.amount / product.compareAtAmount) * 100)

  return (
    <m.article
      initial={{ opacity: 0, y: 40 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "0px 0px -60px" }}
      transition={{ duration: 0.7, delay: (index % 4) * 0.08, ease: [0.22, 1, 0.36, 1] }}
      className={`group flex flex-col ${className}`}
    >
      <div className={`relative overflow-hidden bg-line ${fill ? "aspect-4/5 lg:aspect-auto lg:min-h-0 lg:flex-1" : "aspect-4/5"}`}>
        <Link to={path} state={{ product }} viewTransition tabIndex={-1} aria-hidden="true" className="absolute inset-0">
          <Photo
            src={front?.url} alt="" sizes={sizes}
            className="transition-[scale] duration-900 ease-out-soft group-hover:scale-106"
            style={{ viewTransitionName: isOpening ? "product-photo" : undefined }}
          />
          {back && (
            // Slides open from the bottom edge, like a blind
            <Photo
              src={back.url} alt="" sizes={sizes}
              className="absolute inset-0 transition-[clip-path] duration-700 ease-out-soft [clip-path:inset(100%_0_0_0)] group-hover:[clip-path:inset(0)] max-lg:hidden"
            />
          )}
        </Link>

        {inStock.length === 0 ? <Badge>Sold out</Badge> : reduction > 0 && <Badge>−{reduction}%</Badge>}
        <WishlistButton product={product} className="absolute top-2 right-2 rounded-full bg-white" />

        {/* One tap to add on desktop. On phones the product page is the clearer path. */}
        {inStock.length > 0 && (
          <div className="absolute inset-x-3 bottom-3 flex translate-y-[calc(100%+0.75rem)] flex-wrap gap-1.5 transition-transform duration-500 ease-out-soft group-focus-within:translate-y-0 group-hover:translate-y-0 max-lg:hidden">
            {inStock.slice(0, 6).map((variant) => (
              <button
                key={variant._id} type="button" disabled={isUpdating}
                className="min-h-11 min-w-11 flex-1 rounded-full bg-white px-3 text-sm font-semibold transition-colors hover:bg-ink hover:text-white"
                aria-label={`Add ${product.title} ${optionName(variant)}`}
                onClick={() => add({ productId: product._id, variantId: variant._id })}
              >
                {optionName(variant)}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className={`mt-3 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5 ${fill ? "lg:text-xl" : "text-[0.95rem]"}`}>
        <h3 className="min-w-0 truncate font-medium">
          <Link to={path} state={{ product }} viewTransition className="hover:underline">{product.title}</Link>
        </h3>
        <Price price={price} isRange={isRange} compareAtAmount={product.compareAtAmount} />
      </div>
    </m.article>
  )
}

export const ProductGrid = ({ products }) => (
  <div className="grid grid-cols-2 gap-x-3 gap-y-10 md:gap-x-5 md:gap-y-14 lg:grid-cols-3">
    {products.map((product, index) => (
      <ProductCard key={product._id} product={product} index={index} sizes="(min-width: 1024px) 33vw, 50vw" />
    ))}
  </div>
)

/** One product gets the stage, four stand next to it. Falls back to a plain grid when there are fewer. */
export const ProductFeature = ({ products }) => {
  if (products.length < 5) return <ProductGrid products={products} />

  return (
    <div className="grid grid-cols-2 gap-x-3 gap-y-10 md:gap-x-5 lg:grid-cols-4">
      {products.slice(0, 5).map((product, index) => (
        <ProductCard
          key={product._id} product={product} index={index} fill={index === 0}
          sizes={index === 0 ? "(min-width: 1024px) 50vw, 100vw" : undefined}
          className={index === 0 ? "col-span-2 lg:row-span-2" : ""}
        />
      ))}
    </div>
  )
}

/** Side-scrolling row that runs off the edge of the screen. Swipe, trackpad, arrows or Tab. */
export const ProductRail = ({ title, products }) => {
  const track = useRef(null)
  const move = (direction) => track.current.scrollBy({ left: direction * track.current.clientWidth * 0.7, behavior: "smooth" })

  return (
    <section className="overflow-hidden py-12 md:py-20">
      <div className="mx-auto mb-8 flex max-w-7xl items-end justify-between gap-4 px-5 md:px-10">
        <h2 className="title">{title}</h2>
        <div className="flex gap-2 max-md:hidden">
          <button type="button" className="icon-btn rounded-full border border-ink hover:bg-ink hover:text-white" aria-label="Scroll back" onClick={() => move(-1)}><ArrowLeft size={18} /></button>
          <button type="button" className="icon-btn rounded-full border border-ink hover:bg-ink hover:text-white" aria-label="Scroll on" onClick={() => move(1)}><ArrowRight size={18} /></button>
        </div>
      </div>
      <div
        ref={track}
        className="no-scrollbar flex snap-x scroll-px-5 gap-3 overflow-x-auto px-5 md:gap-5 md:scroll-px-[max(2.5rem,calc((100vw-80rem)/2+2.5rem))] md:px-[max(2.5rem,calc((100vw-80rem)/2+2.5rem))]"
      >
        {products.map((product, index) => (
          <ProductCard key={product._id} product={product} index={index} sizes="(min-width: 768px) 340px, 70vw" className="w-[70vw] shrink-0 snap-start md:w-85" />
        ))}
      </div>
    </section>
  )
}

export const ProductGridSkeleton = ({ count = 6 }) => (
  <div className="grid grid-cols-2 gap-x-3 gap-y-10 md:gap-x-5 lg:grid-cols-3" role="status" aria-label="Loading products">
    {Array.from({ length: count }, (_, index) => (
      <div key={index}>
        <div className="skeleton aspect-4/5" />
        <div className="skeleton mt-3 h-4 w-3/4" />
      </div>
    ))}
  </div>
)

export default ProductCard
