import { useState } from "react"

const MAX_QUANTITY = 20
export const attributesOf = (variant) => variant?.attributes || {}

/** { Size: ["S", "M"], Colour: ["Black"] } across all variants. */
const optionsOf = (variants) => {
  const options = {}
  for (const variant of variants) {
    for (const [name, value] of Object.entries(attributesOf(variant))) {
      options[name] ??= []
      if (!options[name].includes(value)) options[name].push(value)
    }
  }
  return options
}

/** The variant with this option changed, keeping as many other choices as possible. */
const variantWith = (variants, current, name, value) => {
  const score = (variant) => Object.entries(attributesOf(current))
    .filter(([key, chosen]) => key !== name && attributesOf(variant)[key] === chosen).length + (variant.stock > 0 ? 0.5 : 0)

  return variants
    .filter((variant) => attributesOf(variant)[name] === value)
    .sort((a, b) => score(b) - score(a))[0]
}

/** What the customer has chosen on one product: size, colour and quantity. */
export const useVariant = ({ variants }) => {
  const [variantId, setVariantId] = useState(null)
  const [quantity, setQuantity] = useState(1)

  const variant = variants.find((option) => option._id === variantId) || variants.find((option) => option.stock > 0) || variants[0]
  const stock = variant?.stock ?? 0

  return {
    variant,
    stock,
    maxQuantity: Math.min(stock, MAX_QUANTITY),
    quantity: Math.min(quantity, Math.max(stock, 1)),
    setQuantity,
    options: optionsOf(variants),
    matchFor: (name, value) => variantWith(variants, variant, name, value),
    choose: (name, value) => {
      setVariantId(variantWith(variants, variant, name, value)._id)
      setQuantity(1)
    },
  }
}
