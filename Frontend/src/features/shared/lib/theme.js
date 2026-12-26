import { useState } from "react"
import { writeStored } from "./storage"

// index.html applies the saved choice before the first paint, so dark mode never flashes white
export const useTheme = () => {
  const [isDark, setIsDark] = useState(() => document.documentElement.dataset.theme === "dark")

  const toggle = () => {
    const next = isDark ? "light" : "dark"
    const apply = () => {
      document.documentElement.dataset.theme = next
      setIsDark(!isDark)
    }
    writeStored("snitch_theme", next)
    if (document.startViewTransition) document.startViewTransition(apply)
    else apply()
  }

  return { isDark, toggle }
}
