import { Star } from "lucide-react"

const Stars = ({ value, size = 16 }) => (
  <span className="inline-flex" role="img" aria-label={`${value} out of 5`}>
    {[1, 2, 3, 4, 5].map((star) => (
      <Star key={star} size={size} className={star <= Math.round(value) ? "fill-amber text-amber" : "fill-line text-line"} />
    ))}
  </span>
)

export default Stars
