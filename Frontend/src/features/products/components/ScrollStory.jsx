import { useRef } from "react"
import { Link } from "react-router"
import { useReducedMotion, useScroll, useTransform } from "framer-motion"
import * as m from "framer-motion/m"
import Photo from "../../shared/components/Photo"
import { PHOTOS } from "../../shared/lib/constants"

const between = (value, from, to) => Math.min(1, Math.max(0, (value - from) / (to - from)))

const Words = ({ as: Tag, className, ...rest }) => (
  <Tag className={`absolute inset-x-0 bottom-[20%] text-center text-[9.2vw] leading-none font-black whitespace-nowrap ${className}`} {...rest}>
    Made to move
  </Tag>
)

/**
 * The photo opens to full screen and the words stretch with it, both driven by the scroll position.
 * The words exist twice: dark behind the photo and white on it, so they stay readable at every step.
 */
export const ScrollStory = () => {
  const section = useRef(null)
  const isStill = useReducedMotion()
  const { scrollYProgress } = useScroll({ target: section, offset: ["start end", "end end"] })
  const clipPath = useTransform(scrollYProgress, (value) => {
    const closed = 1 - between(value, 0.4, 0.9)
    return `inset(${18 * closed}% ${32 * closed}%)`
  })
  const scale = useTransform(scrollYProgress, (value) => 1.25 - 0.25 * between(value, 0.3, 1))
  const fontStretch = useTransform(scrollYProgress, (value) => `${50 + 75 * between(value, 0.35, 0.95)}%`)
  const words = isStill ? undefined : { fontStretch }

  return (
    <section ref={section} className={isStill ? "" : "h-[190vh]"}>
      <div className="sticky top-0 h-svh overflow-hidden">
        <Words as={m.h2} style={words} />
        <m.div className="absolute inset-0 overflow-hidden text-white" style={isStill ? undefined : { clipPath }}>
          <m.div className="h-full w-full" style={isStill ? undefined : { scale }}>
            <Photo src={PHOTOS.mirror} alt="A man in a dark jacket sitting in front of a round mirror" sizes="100vw" style={{ objectPosition: "50% 55%" }} />
          </m.div>
          <div className="absolute inset-x-0 bottom-0 h-1/2 bg-linear-to-t from-ink/70 to-transparent" />
          <Words as={m.p} aria-hidden="true" className="font-display tracking-[-0.03em]" style={words} />
        </m.div>
        <Link to="/menu" className="btn absolute bottom-[8%] left-1/2 -translate-x-1/2 border-amber bg-none! bg-amber! hover:bg-white!">Shop everything</Link>
      </div>
    </section>
  )
}

const LooseImage = ({ src, alt, to, label, speed, className }) => {
  const frame = useRef(null)
  const isStill = useReducedMotion()
  const { scrollYProgress } = useScroll({ target: frame, offset: ["start end", "end start"] })
  const y = useTransform(scrollYProgress, [0, 1], [speed, -speed])

  return (
    <m.div ref={frame} className={className} style={isStill ? undefined : { y }}>
      <Link to={to} className="group block">
        <span className="block overflow-hidden"><Photo src={src} alt={alt} sizes="(min-width: 768px) 40vw, 90vw" className="transition-[scale] duration-900 ease-out-soft group-hover:scale-105" /></span>
        <span className="mt-4 block font-display text-3xl font-extrabold transition-[font-stretch] duration-500 ease-out-soft font-stretch-semi-condensed group-hover:font-stretch-extra-expanded md:text-5xl">{label}</span>
      </Link>
    </m.div>
  )
}

/** Two looks at different depths: they drift past each other while scrolling. */
export const Looks = () => (
  <section className="mx-auto grid max-w-7xl items-start gap-12 px-5 py-20 md:grid-cols-12 md:px-10 md:py-32">
    <LooseImage src={PHOTOS.coat} alt="A woman in a long blue coat in front of a cathedral" to="/menu?category=Outerwear" label="Big coats" speed={30} className="md:col-span-7 [&_img]:aspect-4/5" />
    <LooseImage src={PHOTOS.neon} alt="A woman in wide striped trousers against a green neon wall" to="/menu?category=Streetwear" label="Loud trousers" speed={90} className="md:col-span-5 md:mt-48 [&_img]:aspect-3/4" />
  </section>
)
