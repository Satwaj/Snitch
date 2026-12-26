import { RouterProvider } from "react-router/dom"
import { LazyMotion, MotionConfig } from "framer-motion"
import { routes } from "./app.routes"

const loadFeatures = () => import("../features/shared/components/motion-features").then((module) => module.default)

const App = () => (
  <LazyMotion features={loadFeatures} strict>
    <MotionConfig reducedMotion="user">
      <RouterProvider router={routes} />
    </MotionConfig>
  </LazyMotion>
)

export default App
