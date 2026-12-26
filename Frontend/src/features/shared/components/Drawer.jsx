import { useEffect, useRef, useState } from "react"
import { X } from "lucide-react"

/**
 * Side panel on the native <dialog>, which gives focus trapping, Escape and an inert page for free.
 * The slide is in the class names: `starting:` for the way in, `transition-discrete` for the way out.
 */
const Drawer = ({ isOpen, onClose, title, side = "right", children }) => {
  const ref = useRef(null)
  // Content stays until the panel has slid out; removing it at once showed an empty panel leaving
  const [hasContent, setHasContent] = useState(isOpen)
  if (isOpen && !hasContent) setHasContent(true)

  useEffect(() => {
    const dialog = ref.current
    if (isOpen && !dialog.open) dialog.showModal()
    if (!isOpen && dialog.open) dialog.close()
    document.documentElement.style.overflow = isOpen ? "hidden" : ""
    return () => { document.documentElement.style.overflow = "" }
  }, [isOpen])

  const away = side === "right"
    ? "right-0 left-auto translate-x-full starting:open:translate-x-full"
    : "left-0 right-auto -translate-x-full starting:open:-translate-x-full"

  return (
    <dialog
      ref={ref}
      aria-label={title}
      onClose={onClose}
      onTransitionEnd={(event) => event.target === ref.current && !isOpen && setHasContent(false)}
      onClick={(event) => event.target === ref.current && onClose()}
      className={`${away} fixed inset-y-0 m-0 h-dvh max-h-none w-full max-w-md bg-paper text-ink transition-all transition-discrete duration-500 ease-out-soft open:translate-x-0 backdrop:bg-night/60 backdrop:opacity-0 backdrop:transition-all backdrop:transition-discrete backdrop:duration-500 open:backdrop:opacity-100 starting:open:backdrop:opacity-0`}
    >
      <div className="flex h-full flex-col">
        <div className="flex items-center justify-between border-b border-line py-2 pr-2 pl-5">
          <h2 className="text-lg font-bold">{title}</h2>
          <button type="button" className="icon-btn" aria-label="Close" onClick={onClose}><X size={20} /></button>
        </div>
        {hasContent && children}
      </div>
    </dialog>
  )
}

export default Drawer
