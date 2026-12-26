import { createBrowserRouter } from "react-router";
import AppLayout from "./AppLayout";
import Home from "../features/products/pages/Home";
import AuthRoute from "../features/auth/components/AuthRoute";
import Protected from "../features/auth/components/Protected";
import RouteError from "../features/shared/pages/RouteError";
import { PageLoader } from "../features/shared/components/States";

/** Every page except Home is its own download, fetched when first opened. */
const page = (path, load) => ({ path, lazy: async () => ({ Component: (await load()).default }) })

export const routes = createBrowserRouter([
  {
    element: <AuthRoute />,
    errorElement: <RouteError />,
    HydrateFallback: PageLoader,
    children: [
      page("/login", () => import("../features/auth/Pages/Login")),
      page("/register", () => import("../features/auth/Pages/Register")),
    ],
  },
  {
    element: <AppLayout />,
    HydrateFallback: PageLoader,
    errorElement: <RouteError />,
    children: [
      {
        // Keeps the navigation on screen when a single page fails
        errorElement: <RouteError />,
        children: [
          { path: "/", element: <Home /> },
          page("/menu", () => import("../features/products/pages/Menu")),
          page("/product/:productId", () => import("../features/products/pages/Productdetail")),
          page("/cart", () => import("../features/cart/pages/Cart")),
          page("/track-order", () => import("../features/cart/pages/TrackOrder")),
          page("/delivery-and-returns", () => import("../features/shared/pages/DeliveryReturns")),
          {
            element: <Protected />,
            children: [
              page("/checkout", () => import("../features/orders/pages/Checkout")),
              page("/order-success/:orderId", () => import("../features/cart/pages/OrderSuccess")),
              page("/orders", () => import("../features/orders/pages/Orders")),
              page("/orders/:orderId", () => import("../features/orders/pages/OrderDetail")),
              page("/wishlist", () => import("../features/account/pages/Wishlist")),
              page("/profile", () => import("../features/products/pages/Profile")),
            ],
          },
          {
            element: <Protected roles={["seller", "admin"]} />,
            children: [
              page("/seller/dashboard", () => import("../features/products/pages/Dashboard")),
              page("/seller/create-product", () => import("../features/products/pages/CreateProduct")),
              page("/seller/product/:productId", () => import("../features/products/pages/SellerProductDetails")),
            ],
          },
          page("*", () => import("../features/shared/pages/NotFound")),
        ],
      },
    ],
  },
]);
