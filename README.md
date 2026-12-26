# 🛍️ Snitch - Full Stack MERN E-Commerce Platform

📖 **[Read the case study](https://satwaj.vercel.app/work/snitch)** · 🌐 **[My portfolio](https://satwaj.vercel.app)**

A modern full-stack e-commerce platform inspired by Snitch, built with the MERN stack. The application provides a seamless shopping experience with secure authentication, online payments, Google OAuth, admin dashboard, and responsive UI.

---

## 🚀 Live Demo

### Frontend
https://snitch-nine.vercel.app

### Backend
https://snitch-1-ytu0.onrender.com

---

## ✨ Features

### 🛒 Shopping
- Search, categories, size, price and stock filters, sorting and pages, all shareable by link
- Sizes and colours with their own stock and price
- Cart that works before signing in and moves into the account afterwards
- Quick view, wishlist, recently viewed, recent searches, and reviews from customers who bought the product
- Dark mode

### 💳 Checkout and orders
- Razorpay (cards, UPI, net banking, wallets) and cash on delivery
- Saved addresses, coupons, optional delivery fee with a free-delivery threshold
- Stock is taken safely when several people buy the last piece; if it sells out during payment, the customer is refunded
- Order history, order again, tracking, printable receipt, cancellation with automatic refund

### 🏪 Sellers and admins
- Sales overview, order fulfilment with courier and tracking number, product and stock editing
- New sellers are approved by an admin before their products appear, and can be blocked at any time
- Sellers only see and change their own items; admins manage every product, seller and coupon

### 👤 Accounts and security
- Email and password or Google sign in, HTTP-only cookies, role checks on the server
- Rate limits, input validation, security headers, a fixed list of allowed origins

---

# 🛠️ Tech Stack

## Frontend

- React.js
- Vite
- Tailwind CSS
- Redux Toolkit
- React Router
- RTK Query
- Framer Motion

## Backend

- Node.js
- Express.js
- MongoDB
- Mongoose
- JWT
- Passport.js
- Google OAuth
- Razorpay
- Cookie Parser
- Express Validator

## Deployment

- Frontend → Vercel
- Backend → https://snitch-1-ytu0.onrender.com
- Database → MongoDB Atlas

---

# 📁 Folder Structure

```
Snitch/
│
├── frontend/
│   ├── src/
│   ├── public/
│   └── vite.config.js
│
├── backend/
│   ├── src/
│   ├── routes/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── config/
│   └── server.js
│
└── README.md
```

---

# ⚙️ Running it locally

```bash
git clone https://github.com/Satwaj/Snitch.git

cd Snitch/Backend
npm install
cp .env.example .env     # then fill it in
npm run dev              # http://localhost:3000

cd ../Frontend
npm install
npm run dev              # http://localhost:5173
```

In development the frontend talks to `localhost:3000` (see `Frontend/.env.development`).

| Command (in `Backend`) | What it does |
| --- | --- |
| `npm test` | Runs the tests on a temporary in-memory database |
| `npm run seed` | Fills a **local** database with demo products and accounts |
| `npm run make-admin -- you@example.com` | Makes an existing account an admin |

---

# 🚢 Deploying

Deploy the backend and the frontend together: they changed together.

- **Render:** all variables are listed in `Backend/.env.example`. `CLIENT_URL` must be the address of the shop. Other sites that may call the API, such as Vercel previews, go in `ALLOWED_ORIGINS`.
- **Vercel:** set `VITE_API_URL` to the backend address.
- **Razorpay webhook:** in the Razorpay dashboard add `https://<backend>/api/orders/webhook` for `payment.captured` and `order.paid`, and put its secret in `RAZORPAY_WEBHOOK_SECRET`. Without it, an order is not confirmed if the customer closes the tab right after paying.

---

# 📸 Screenshots

- Home Page
- Product Page
- Cart
- Checkout
- Payment
- Orders
- Admin Dashboard

(Add screenshots here)

---

# Future Enhancements

- Emails: order confirmation and password reset
- Return requests
- Tax invoices

---

# Author

**Satwaj Bachhav**

Portfolio: https://satwaj.vercel.app

GitHub: https://github.com/Satwaj

LinkedIn: https://www.linkedin.com/in/satwaj-bachhav-50825a281/

---

## ⭐ If you like this project, don't forget to star the repository!
