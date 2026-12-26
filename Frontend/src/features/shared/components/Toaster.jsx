import { useEffect } from "react"
import { useDispatch, useSelector } from "react-redux"
import { AnimatePresence } from "framer-motion"
import * as m from "framer-motion/m"
import { Check, TriangleAlert, X } from "lucide-react"
import { dismissToast } from "../state/ui.slice"

const Toast = ({ toast }) => {
  const dispatch = useDispatch()
  const isError = toast.type === "error"

  useEffect(() => {
    const timer = setTimeout(() => dispatch(dismissToast(toast.id)), isError ? 7000 : 3500)
    return () => clearTimeout(timer)
  }, [dispatch, toast.id, isError])

  return (
    <m.li
      layout
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, x: 40 }}
      className="flex items-start gap-3 bg-ink p-4 text-sm text-white shadow-xl"
    >
      {isError
        ? <TriangleAlert size={18} className="mt-0.5 shrink-0 text-amber" />
        : <Check size={18} className="mt-0.5 shrink-0 text-amber" />}
      <p className="flex-1">{toast.message}</p>
      <button type="button" aria-label="Dismiss" className="-m-2 p-2" onClick={() => dispatch(dismissToast(toast.id))}>
        <X size={16} />
      </button>
    </m.li>
  )
}

const Toaster = () => {
  const toasts = useSelector((state) => state.ui.toasts)

  return (
    <ul aria-live="polite" className="no-print fixed inset-x-4 bottom-4 z-60 flex flex-col gap-2 sm:left-auto sm:w-96">
      <AnimatePresence>
        {toasts.map((toast) => <Toast key={toast.id} toast={toast} />)}
      </AnimatePresence>
    </ul>
  )
}

export default Toaster
