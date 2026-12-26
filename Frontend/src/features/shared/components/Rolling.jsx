import { AnimatePresence } from "framer-motion"
import * as m from "framer-motion/m"

/** Text that rolls over to its new value, so a changed price is noticed. */
const Rolling = ({ value }) => (
  <span className="relative inline-flex overflow-hidden">
    <AnimatePresence mode="popLayout" initial={false}>
      <m.span
        key={value} initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "-100%" }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }} className="inline-block"
      >
        {value}
      </m.span>
    </AnimatePresence>
  </span>
)

export default Rolling
