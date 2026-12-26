import { useRef, useState } from "react"
import { useViewTransitionState } from "react-router"
import Photo from "../../shared/components/Photo"

/** Swipe on phones, thumbnails and pointer zoom on desktop. One scroller does both. */
const Gallery = ({ images, title, path }) => {
  const track = useRef(null)
  const [current, setCurrent] = useState(0)
  const isTransitioning = useViewTransitionState(path)

  const show = (index) => track.current.scrollTo({ left: index * track.current.clientWidth, behavior: "smooth" })

  const zoom = (event) => {
    if (event.pointerType !== "mouse") return
    const box = event.currentTarget.getBoundingClientRect()
    const photo = event.currentTarget.firstElementChild
    photo.style.transformOrigin = `${((event.clientX - box.left) / box.width) * 100}% ${((event.clientY - box.top) / box.height) * 100}%`
    photo.style.scale = "1.9"
  }
  const unzoom = (event) => { event.currentTarget.firstElementChild.style.scale = "1" }

  return (
    <div className="flex min-w-0 flex-col-reverse gap-3 md:flex-row md:items-start">
      {images.length > 1 && (
        <div className="no-scrollbar flex gap-2 overflow-x-auto md:w-20 md:flex-col" role="group" aria-label="Photos">
          {images.map((image, index) => (
            <button
              key={image._id || image.url} type="button" aria-label={`Photo ${index + 1}`} aria-pressed={current === index}
              className="aspect-3/4 w-16 shrink-0 border-2 border-transparent opacity-60 transition-opacity hover:opacity-100 aria-pressed:border-ink aria-pressed:opacity-100 md:w-full"
              onClick={() => show(index)}
            >
              <Photo src={image.url} alt="" sizes="80px" />
            </button>
          ))}
        </div>
      )}
      <div
        ref={track}
        className="no-scrollbar flex min-w-0 flex-1 snap-x snap-mandatory overflow-x-auto bg-line"
        onScroll={(event) => setCurrent(Math.round(event.currentTarget.scrollLeft / event.currentTarget.clientWidth))}
      >
        {images.map((image, index) => (
          <div
            key={image._id || image.url} className="aspect-3/4 w-full shrink-0 snap-center overflow-hidden md:cursor-zoom-in"
            onPointerMove={zoom} onPointerLeave={unzoom}
          >
            <Photo
              src={image.url} alt={`${title}, photo ${index + 1}`} sizes="(min-width: 1024px) 55vw, 100vw" priority={index === 0}
              className="transition-[scale] duration-300 ease-out"
              style={{ viewTransitionName: isTransitioning && index === 0 ? "product-photo" : undefined }}
            />
          </div>
        ))}
      </div>
    </div>
  )
}

export default Gallery
