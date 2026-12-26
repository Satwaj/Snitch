import { useEffect, useState } from "react"
import { ArrowUp } from "lucide-react"

const BackToTop = () => {
  const [isShown, setIsShown] = useState(false)

  useEffect(() => {
    // React ignores a state that did not change, so this only renders when the button appears or leaves
    const onScroll = () => setIsShown(window.scrollY > window.innerHeight * 1.5)
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => window.removeEventListener("scroll", onScroll)
  }, [])

  return (
    <button
      type="button" aria-label="Back to top" inert={!isShown} onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
      className={`no-print fixed right-4 bottom-36 z-30 grid size-12 place-items-center rounded-full bg-coal text-snow shadow-lg transition-[opacity,translate] duration-300 lg:right-6 lg:bottom-32 ${isShown ? "" : "translate-y-4 opacity-0"}`}
    >
      <ArrowUp size={20} />
    </button>
  )
}

export default BackToTop
