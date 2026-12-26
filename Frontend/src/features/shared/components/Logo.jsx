/** An S made of two hooks that clip together. Colour comes from the text around it. */
export const Mark = ({ className = "size-8" }) => (
  <svg viewBox="7 7 34 34" className={`mark ${className}`} fill="none" stroke="currentColor" strokeWidth="6.5" aria-hidden="true">
    <path pathLength="1" d="M37 12.5H18.75a5.75 5.75 0 0 0 0 11.5H22" />
    <path pathLength="1" d="M11 35.5h18.25a5.75 5.75 0 0 0 0-11.5H26" />
  </svg>
)

const Logo = () => (
  <span className="flex items-center gap-2">
    <Mark className="size-7" />
    <span className="font-display text-[1.6rem] leading-none font-extrabold tracking-[-0.04em] font-stretch-expanded">snitch</span>
  </span>
)

export default Logo
