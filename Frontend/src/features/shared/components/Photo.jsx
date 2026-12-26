import { imageUrl } from "../lib/format"

const WIDTHS = [320, 480, 768, 1200, 1800]

/** Product photo that downloads only the size it is shown at. Set `priority` for the first one on screen. */
const Photo = ({ src, alt, sizes, priority = false, className = "", ...rest }) => (
  <img
    src={imageUrl(src, 768)}
    srcSet={WIDTHS.map((width) => `${imageUrl(src, width)} ${width}w`).join(", ")}
    sizes={sizes}
    alt={alt}
    loading={priority ? "eager" : "lazy"}
    fetchPriority={priority ? "high" : "auto"}
    decoding="async"
    className={`h-full w-full object-cover ${className}`}
    {...rest}
  />
)

export default Photo
