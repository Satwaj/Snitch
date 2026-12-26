import { useState } from "react"
import { AnimatePresence } from "framer-motion"
import * as m from "framer-motion/m"

const KEY = "snitch_welcome_loaded"
const SOFT = [0.22, 1, 0.36, 1]

const isFirstVisit = () => {
  try {
    if (sessionStorage.getItem(KEY)) return false
    sessionStorage.setItem(KEY, "true")
    return !matchMedia("(prefers-reduced-motion: reduce)").matches
  } catch {
    return false
  }
}

/**
 * Half of the screen with the full picture inside, so the two halves can part along the middle.
 * They overlap by a pixel: on odd screen heights an exact half leaves a visible line.
 */
const Half = ({ isTop, onReady }) => (
  <m.div
    exit={{ y: isTop ? "-101%" : "101%" }}
    transition={{ duration: 0.85, ease: [0.76, 0, 0.24, 1] }}
    className={`absolute inset-x-0 h-[calc(50%+1px)] overflow-hidden bg-amber text-ink ${isTop ? "top-0" : "bottom-0"}`}
  >
    <div className={`absolute inset-x-0 grid h-[100dvh] place-items-center ${isTop ? "top-0" : "bottom-0"}`}>
      <m.span
        initial={{ fontStretch: "50%" }}
        animate={{ fontStretch: "150%" }}
        transition={{ duration: 1.15, ease: SOFT }}
        onAnimationComplete={onReady}
        className="font-display text-[17vw] leading-none font-extrabold tracking-[-0.05em]"
      >
        snitch
      </m.span>
    </div>
  </m.div>
)

/** Once per session: the name stretches out, then the screen parts. The page loads underneath meanwhile. */
const WelcomeLoader = () => {
  const [isVisible, setIsVisible] = useState(isFirstVisit)

  return (
    <AnimatePresence>
      {isVisible && (
        <m.div key="curtain" exit={{ opacity: 1 }} transition={{ duration: 0.85 }} aria-hidden="true" className="pointer-events-none fixed inset-0 z-50">
          <Half isTop onReady={() => setIsVisible(false)} />
          <Half />
        </m.div>
      )}
    </AnimatePresence>
  )
}

export default WelcomeLoader
