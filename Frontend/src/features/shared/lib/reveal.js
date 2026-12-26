const EASE = "cubic-bezier(0.22, 1, 0.36, 1)"
let observer
let isGoingBack = false

// After Back everything was already seen; playing it again only gets in the way
window.addEventListener("popstate", () => {
  isGoingBack = true
  setTimeout(() => { isGoingBack = false }, 800)
})

const play = (element) => element.animate(
  [{ opacity: 0, translate: "0 36px" }, { opacity: 1, translate: "0 0" }],
  { duration: 700, delay: Number(element.dataset.order || 0) * 80, easing: EASE, fill: "backwards" },
)

const isStill = () => isGoingBack || matchMedia("(prefers-reduced-motion: reduce)").matches

/** True while the browser itself is blending two pages (a photo flying from the grid to its page). */
const isBlending = () => {
  try {
    return document.documentElement.matches(":active-view-transition")
  } catch {
    return false
  }
}

/** Ref for a new page: it settles in once, unless the browser is already animating the change. */
export const enterPage = (element) => {
  if (!element || isStill() || isBlending()) return
  element.animate([{ opacity: 0, translate: "0 14px" }, { opacity: 1, translate: "0 0" }], { duration: 450, easing: EASE })
}

/**
 * Use as a ref: the element rises in the first time it is scrolled into view (`data-order` staggers a row).
 * It is visible by default and only hidden by the running animation, so it can never get stuck invisible.
 */
export const reveal = (element) => {
  if (!element || isStill()) return undefined

  observer ??= new IntersectionObserver((entries) => {
    for (const { isIntersecting, target } of entries) {
      if (!isIntersecting) continue
      observer.unobserve(target)
      play(target)
    }
  })

  if (element.getBoundingClientRect().top < window.innerHeight) play(element)
  else observer.observe(element)
  return () => observer.unobserve(element)
}
