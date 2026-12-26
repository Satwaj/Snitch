import { readStored, writeStored } from "./storage"

const KEY = "snitch_recently_viewed"
const LIMIT = 8

export const recentProducts = () => {
  const list = readStored(KEY, [])
  return Array.isArray(list) ? list.filter((product) => product?._id && product.price && product.images) : []
}

/** Keeps just enough to draw a small tile. Price is refreshed whenever the product is opened again. */
export const rememberProduct = ({ _id, title, price, images }) => {
  const others = recentProducts().filter((product) => product._id !== _id)
  writeStored(KEY, [{ _id, title, price, images: images.slice(0, 1) }, ...others].slice(0, LIMIT))
}
