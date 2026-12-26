import { useEffect, useRef, useState } from "react";
import { useDispatch } from "react-redux";
import { Link, NavLink, useNavigate } from "react-router";
import { AnimatePresence } from "framer-motion";
import * as m from "framer-motion/m";
import { Heart, History, Menu as MenuIcon, Moon, Search, ShoppingBag, Sun, User } from "lucide-react";
import { useAuth } from "../../auth/hook/useAuth";
import { useLogoutMutation } from "../../auth/services/auth.api";
import { useCart } from "../../cart/hook/useCart";
import { useGetProductsQuery } from "../../products/services/product.api";
import { CATEGORIES } from "../lib/constants";
import { errorMessage, money, priceFrom } from "../lib/format";
import { readStored, writeStored } from "../lib/storage";
import { useTheme } from "../lib/theme";
import { setCartOpen, showToast } from "../state/ui.slice";
import Drawer from "./Drawer";
import Logo from "./Logo";
import Photo from "./Photo";

const useDebounced = (value, delay) => {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay)
    return () => clearTimeout(timer)
  }, [value, delay])
  return debounced
}

const RECENT_KEY = "snitch_recent_searches"
const readRecent = () => {
  const list = readStored(RECENT_KEY, [])
  return Array.isArray(list) ? list.filter((term) => typeof term === "string").slice(0, 5) : []
}

const ThemeButton = () => {
  const { isDark, toggle } = useTheme()
  return (
    <button type="button" className="icon-btn" aria-label={isDark ? "Use light mode" : "Use dark mode"} onClick={toggle}>
      {isDark ? <Sun size={20} /> : <Moon size={20} />}
    </button>
  )
}

const SearchBox = ({ onDone }) => {
  const navigate = useNavigate()
  const [query, setQuery] = useState("")
  const [isOpen, setIsOpen] = useState(false)
  const [recent, setRecent] = useState(readRecent)
  const term = useDebounced(query.trim(), 250)
  const { currentData } = useGetProductsQuery({ q: term, limit: 5 }, { skip: term.length < 2 })
  const matches = term.length < 2 ? [] : currentData?.products ?? []

  const remember = (list) => {
    setRecent(list)
    writeStored(RECENT_KEY, list)
  }

  const searchFor = (text) => {
    if (text) remember([text, ...recent.filter((item) => item.toLowerCase() !== text.toLowerCase())].slice(0, 5))
    go(text ? `/menu?q=${encodeURIComponent(text)}` : "/menu")
  }

  const go = (path) => {
    setIsOpen(false)
    setQuery("")
    onDone?.()
    navigate(path)
  }

  return (
    <form
      role="search"
      className="relative w-full"
      onSubmit={(event) => {
        event.preventDefault()
        searchFor(query.trim())
      }}
      onFocus={() => setIsOpen(true)}
      onBlur={(event) => !event.currentTarget.contains(event.relatedTarget) && setIsOpen(false)}
      onKeyDown={(event) => event.key === "Escape" && setIsOpen(false)}
    >
      <Search size={18} className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-concrete" />
      <input
        type="search"
        className="input py-2.5 pl-11"
        placeholder="Search products"
        aria-label="Search products"
        value={query}
        onChange={(event) => { setQuery(event.target.value); setIsOpen(true) }}
      />
      <AnimatePresence>
        {isOpen && !query && recent.length > 0 && (
          <m.div
            key="recent" initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.18 }}
            className="absolute inset-x-0 top-full z-50 mt-1 border border-line bg-white py-2 shadow-xl"
          >
            <p className="flex justify-between px-4 py-2 text-sm text-concrete">
              Recent searches <button type="button" className="link" onClick={() => remember([])}>Clear</button>
            </p>
            {recent.map((text) => (
              <button key={text} type="button" className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm hover:bg-paper" onClick={() => searchFor(text)}>
                <History size={16} className="text-concrete" /> {text}
              </button>
            ))}
          </m.div>
        )}
        {isOpen && matches.length > 0 && (
          <m.ul
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.18 }}
            className="absolute inset-x-0 top-full z-50 mt-1 border border-line bg-white shadow-xl"
          >
            {matches.map((product) => (
              <li key={product._id}>
                <button
                  type="button"
                  className="flex w-full items-center gap-4 p-3 text-left hover:bg-paper"
                  onClick={() => go(`/product/${product._id}`)}
                >
                  <span className="block h-14 w-11 shrink-0 bg-line"><Photo src={product.images[0]?.url} alt="" sizes="44px" /></span>
                  <span className="min-w-0 flex-1 truncate text-sm font-medium">{product.title}</span>
                  <span className="text-sm text-concrete">{money(priceFrom(product).price.amount, product.price.currency)}</span>
                </button>
              </li>
            ))}
          </m.ul>
        )}
      </AnimatePresence>
    </form>
  )
}

const accountLinks = (user) => [
  ["/profile", "Account details"],
  ["/orders", "Orders"],
  ["/wishlist", "Wishlist"],
  ...(user.role === "buyer" ? [] : [["/seller/dashboard", user.role === "admin" ? "Admin dashboard" : "Seller dashboard"]]),
]

const useSignOut = () => {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const [logout] = useLogoutMutation()

  return async () => {
    try {
      // Leave first: a protected page would otherwise send them to sign in again
      navigate("/")
      await logout().unwrap()
      dispatch(showToast("Signed out"))
    } catch (error) {
      dispatch(showToast(errorMessage(error), "error"))
    }
  }
}

const AccountMenu = ({ user }) => {
  const [isOpen, setIsOpen] = useState(false)
  const signOut = useSignOut()
  const close = () => setIsOpen(false)

  return (
    <div
      className="relative hidden lg:block"
      onBlur={(event) => !event.currentTarget.contains(event.relatedTarget) && close()}
      onKeyDown={(event) => event.key === "Escape" && close()}
    >
      <button type="button" className="icon-btn" aria-label="Account" aria-expanded={isOpen} onClick={() => setIsOpen(!isOpen)}>
        <User size={20} />
      </button>
      <AnimatePresence>
        {isOpen && (
          <m.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.18 }}
            className="absolute top-full right-0 z-50 mt-1 w-60 border border-line bg-white py-2 shadow-xl"
          >
            <p className="truncate border-b border-line px-4 pb-3 text-sm font-semibold">{user.fullname}</p>
            {accountLinks(user).map(([to, label]) => (
              <Link key={to} to={to} className="block px-4 py-2.5 text-sm hover:bg-paper" onClick={close}>{label}</Link>
            ))}
            <button type="button" className="block w-full px-4 py-2.5 text-left text-sm text-danger hover:bg-paper" onClick={() => { close(); signOut() }}>
              Sign out
            </button>
          </m.div>
        )}
      </AnimatePresence>
    </div>
  )
}

const MobileMenu = ({ isOpen, onClose, user }) => {
  const signOut = useSignOut()
  const links = [
    ["/menu", "Shop everything"],
    ...CATEGORIES.map((category) => [`/menu?category=${category}`, category]),
    ["/track-order", "Track an order"],
    ...(user ? accountLinks(user) : [["/login", "Sign in"], ["/register", "Create an account"]]),
  ]

  return (
    <Drawer isOpen={isOpen} onClose={onClose} title="Menu" side="left">
      <div className="flex-1 overflow-y-auto p-5">
        <SearchBox onDone={onClose} />
        <nav className="mt-6 flex flex-col">
          {links.map(([to, label]) => (
            <Link key={to} to={to} className="border-b border-line py-3.5 text-lg font-semibold" onClick={onClose}>{label}</Link>
          ))}
          {user && (
            <button type="button" className="py-3.5 text-left text-lg font-semibold text-danger" onClick={() => { onClose(); signOut() }}>
              Sign out
            </button>
          )}
        </nav>
      </div>
    </Drawer>
  )
}

const Navbar = () => {
  const dispatch = useDispatch()
  const { user, isLoading } = useAuth()
  const { cart } = useCart()
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const header = useRef(null)

  // Hides while reading down, returns on the way up. Written to the DOM so scrolling never re-renders React.
  useEffect(() => {
    let previous = window.scrollY
    const onScroll = () => {
      const { scrollY } = window
      if (Math.abs(scrollY - previous) < 6) return
      const hasFocus = header.current.contains(document.activeElement)
      header.current.dataset.hidden = scrollY > previous && scrollY > 160 && !hasFocus
      previous = scrollY
    }
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => window.removeEventListener("scroll", onScroll)
  }, [])

  return (
    <header ref={header} className="no-print sticky top-0 z-40 border-b border-line bg-paper transition-transform duration-300 data-[hidden=true]:-translate-y-full">
      <div className="mx-auto flex h-18 max-w-7xl items-center gap-2 px-3 md:px-10 lg:gap-8">
        <button type="button" className="icon-btn lg:hidden" aria-label="Open menu" onClick={() => setIsMenuOpen(true)}>
          <MenuIcon size={22} />
        </button>
        <Link to="/" className="logo"><Logo /></Link>

        <nav className="hidden shrink-0 items-center gap-6 text-sm font-medium whitespace-nowrap lg:flex">
          <NavLink to="/menu" end className="link no-underline hover:underline aria-[current=page]:underline">Shop</NavLink>
          <NavLink to="/track-order" className="link no-underline hover:underline aria-[current=page]:underline">Track an order</NavLink>
        </nav>

        <div className="ml-auto hidden w-full max-w-sm lg:block"><SearchBox /></div>

        <div className="ml-auto flex items-center lg:ml-0">
          <ThemeButton />
          <Link to="/wishlist" className="icon-btn" aria-label="Wishlist"><Heart size={20} /></Link>
          {user && <AccountMenu user={user} />}
          {!user && !isLoading && <Link to="/login" className="hidden px-3 text-sm font-semibold whitespace-nowrap hover:text-bronze lg:block">Sign in</Link>}
          <button type="button" className="icon-btn relative" aria-label={`Cart, ${cart.count} items`} onClick={() => dispatch(setCartOpen(true))}>
            <ShoppingBag size={20} />
            {cart.count > 0 && (
              // The key restarts the pop each time the number changes
              <span key={cart.count} className="animate-pop absolute top-1 right-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-camel px-1 text-xs font-bold text-snow tabular-nums">
                {cart.count}
              </span>
            )}
          </button>
        </div>
      </div>
      <MobileMenu isOpen={isMenuOpen} onClose={() => setIsMenuOpen(false)} user={user} />
    </header>
  );
};

export default Navbar;
