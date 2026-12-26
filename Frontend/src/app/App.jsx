import { RouterProvider } from "react-router/dom"
import { LazyMotion, MotionConfig } from "framer-motion"
import { routes } from "./app.routes"

const loadFeatures = () => import("../features/shared/components/motion-features").then((module) => module.default)

// Most visits go from Home to a product, so that page is fetched while the browser has nothing else to do
const whenIdle = window.requestIdleCallback ?? ((task) => setTimeout(task, 2000))
whenIdle(() => import("../features/products/pages/Productdetail").catch(() => {}))

const App = () => (
  <LazyMotion features={loadFeatures} strict>
    <MotionConfig reducedMotion="user">
      <RouterProvider router={routes} />
    </MotionConfig>
  </LazyMotion>
)

export default App
