import { useId } from "react"

/** Label, input and hint. Pass `as="textarea"` or `as="select"` for the other controls. */
const Field = ({ label, hint, as: Control = "input", className = "", children, ...props }) => {
  const id = useId()

  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium">{label}</label>
      <Control id={id} className="input" aria-describedby={hint ? `${id}-hint` : undefined} {...props}>
        {children}
      </Control>
      {hint && <p id={`${id}-hint`} className="mt-1.5 text-sm text-concrete">{hint}</p>}
    </div>
  )
}

export default Field
