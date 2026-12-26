import { useRouteError } from "react-router"

/** Also covers a page file that is gone because the site was updated while the tab was open. */
const RouteError = () => {
  console.error(useRouteError())

  return (
    <div className="page flex min-h-[60vh] flex-col items-start justify-center gap-5">
      <title>Something went wrong | Snitch</title>
      <h1 className="title">This page hit a problem</h1>
      <p className="max-w-prose text-concrete">Reload to try again. Your cart is saved.</p>
      <button type="button" className="btn btn-primary" onClick={() => window.location.reload()}>Reload the page</button>
    </div>
  )
}

export default RouteError
