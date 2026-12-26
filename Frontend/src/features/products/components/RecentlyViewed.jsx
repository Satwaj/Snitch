import { useState } from "react"
import { Link } from "react-router"
import Photo from "../../shared/components/Photo"
import { recentProducts } from "../../shared/lib/recent"

const RecentlyViewed = ({ exceptId }) => {
  const [recent] = useState(recentProducts)
  const products = recent.filter((product) => product._id !== exceptId)
  if (products.length === 0) return null

  return (
    <section className="page">
      <h2 className="mb-6 text-2xl font-bold">Recently viewed</h2>
      <ul className="no-scrollbar -mx-5 flex snap-x gap-3 overflow-x-auto px-5 md:mx-0 md:px-0">
        {products.map((product) => (
          <li key={product._id} className="w-32 shrink-0 snap-start md:w-40">
            <Link to={`/product/${product._id}`} className="group block">
              <span className="block aspect-3/4 overflow-hidden bg-line">
                <Photo src={product.images[0]?.url} alt="" sizes="160px" className="transition-transform duration-700 group-hover:scale-105" />
              </span>
              <span className="mt-2 block truncate text-sm font-medium">{product.title}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}

export default RecentlyViewed
