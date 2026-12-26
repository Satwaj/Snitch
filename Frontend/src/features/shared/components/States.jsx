import { errorMessage } from "../lib/format"
import { Mark } from "./Logo"

export const PageLoader = () => (
  <div className="grid min-h-[60vh] place-items-center" role="status">
    <Mark className="mark-loading size-12" />
    <span className="sr-only">Loading</span>
  </div>
)

export const EmptyState = ({ title, children, action }) => (
  <div className="flex flex-col items-start gap-4 border border-line bg-white p-8 md:p-12">
    <h2 className="text-2xl font-bold">{title}</h2>
    {children && <p className="max-w-prose text-concrete">{children}</p>}
    {action}
  </div>
)

export const ErrorState = ({ error, onRetry }) => (
  <EmptyState
    title="This did not load"
    action={onRetry && <button type="button" className="btn btn-primary" onClick={onRetry}>Try again</button>}
  >
    {errorMessage(error)}
  </EmptyState>
)

export const FormError = ({ error }) => error && (
  <p role="alert" className="border-l-4 border-danger bg-white px-4 py-3 text-sm text-danger">
    {error instanceof Error ? error.message : errorMessage(error)}
  </p>
)
