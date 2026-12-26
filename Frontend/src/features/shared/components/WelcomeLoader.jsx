import { useState } from "react"
import { Mark } from "./Logo"

const KEY = "snitch_welcome_loaded"
const STRIPS = [0, 1, 2, 3, 4]

const isFirstVisit = () => {
  try {
    if (sessionStorage.getItem(KEY)) return false
    sessionStorage.setItem(KEY, "true")
    return !matchMedia("(prefers-reduced-motion: reduce)").matches
  } catch {
    return false
  }
}

/** Once per session. The page loads underneath meanwhile and is never blocked. Motion is in App.css. */
const WelcomeLoader = () => {
  const [isVisible, setIsVisible] = useState(isFirstVisit)
  if (!isVisible) return null

  return (
    <div
      aria-hidden="true" className="pointer-events-none fixed inset-0 z-70 flex overflow-hidden"
      onAnimationEnd={(event) => event.animationName === "strip-up" && event.target.dataset.last && setIsVisible(false)}
    >
      {STRIPS.map((strip) => (
        <span key={strip} className="welcome-strip" style={{ "--i": strip }} data-last={strip === STRIPS.at(-1) || undefined} />
      ))}
      <span className="welcome-cover absolute inset-0" />
      <div className="welcome-logo absolute inset-0 grid place-content-center justify-items-center text-snow">
        <Mark className="size-20 overflow-visible md:size-28" />
        <span className="mt-5 flex overflow-hidden font-display text-5xl leading-tight font-extrabold tracking-[-0.03em] text-snow font-stretch-extra-expanded md:text-7xl">
          {[..."snitch"].map((letter, index) => (
            <span key={index} className="welcome-letter inline-block" style={{ "--i": index }}>{letter}</span>
          ))}
        </span>
        <span className="welcome-line mt-4 h-0.5 w-40 bg-sand md:w-56" />
      </div>
    </div>
  )
}

export default WelcomeLoader
