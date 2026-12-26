import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Outlet, ScrollRestoration, useLocation, useNavigation } from "react-router";
import Footer from "../features/shared/components/Footer";
import Navbar from "../features/shared/components/Navbar";
import Toaster from "../features/shared/components/Toaster";
import WelcomeLoader from "../features/shared/components/WelcomeLoader";
import QuickView from "../features/products/components/QuickView";
import BackToTop from "../features/shared/components/BackToTop";
import CartDrawer from "../features/cart/components/CartDrawer";
import { enterPage } from "../features/shared/lib/reveal";
import { useAuth } from "../features/auth/hook/useAuth";
import { useMergeCartMutation } from "../features/cart/services/cart.api";
import { setGuestCart } from "../features/cart/state/cart.slice";

/** Moves what a visitor collected into their account, however they signed in (form or Google). */
const useMergeGuestCart = () => {
  const dispatch = useDispatch()
  const { user } = useAuth()
  const lines = useSelector((state) => state.guestCart)
  const [mergeCart] = useMergeCartMutation()

  useEffect(() => {
    if (!user || lines.length === 0) return
    // Cleared first so a second render cannot add everything twice
    dispatch(setGuestCart([]))
    mergeCart(lines)
  }, [user, lines, dispatch, mergeCart])
}

/** Every first page of a visit has the key "default", so by itself it would reuse another page's position. */
const scrollKey = ({ key, pathname, search }) => (key === "default" ? pathname + search : key)

const AppLayout = () => {
  const { state } = useNavigation()
  const { pathname } = useLocation()
  useMergeGuestCart()

  return (
    <>
      <a href="#main" className="sr-only z-60 bg-ink px-4 py-3 text-white focus:not-sr-only focus:fixed focus:top-2 focus:left-2">
        Skip to content
      </a>
      <div
        aria-hidden="true"
        className={`fixed inset-x-0 top-0 z-60 h-0.5 origin-left bg-camel transition-transform duration-700 ${state === "loading" ? "scale-x-90" : "scale-x-0"}`}
      />
      <WelcomeLoader />
      <Navbar />
      <main id="main" key={pathname} ref={enterPage} className="min-h-[70vh]"><Outlet /></main>
      <Footer />
      <CartDrawer />
      <QuickView />
      <BackToTop />
      <Toaster />
      <ScrollRestoration getKey={scrollKey} />
    </>
  );
};

export default AppLayout;
