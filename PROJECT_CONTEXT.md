# Deep Sales Agency (DSA) — Project Context

> **Purpose:** Concise living context file for Deep Sales Agency (MERN wholesale distributor app). Updated as milestones complete so any developer or AI can immediately understand the architecture, business rules, and current progress.

## 1. Overview & Tech Stack

**Domain:** Wholesale distributor of boxed water bottles and cold drinks (e.g., Bisleri, Thums Up, Fanta).

- **Front end (`client/`):** React 19 + Vite, HTML, CSS, `react-router-dom`, `axios`, `react-hot-toast`, `lucide-react`, `@react-oauth/google`
- **Back end (`server/`):** Node.js, Express, Mongoose, JWT (`jsonwebtoken`), `bcryptjs`, `google-auth-library`, `multer`, `cors`, `dotenv`
- **Database:** MongoDB (single unified `User` collection + domain collections)
- **Images:** Local-first (`STORAGE_MODE=local` -> `server/uploads/` served at `/uploads/...`), swappable to Cloudinary (`STORAGE_MODE=cloudinary`) on deployment without changing controllers/UI.
- **Auth:** Manual email/password + Google OAuth (ID token verified server-side via `google-auth-library`). Both issue the same JWT.

## 2. Roles & Core Rules

| Role | Self-Register? | Sub-modules |
| :--- | :--- | :--- |
| **Owner** | No (seeded directly in DB) | Profile, Products, Workers, Suppliers, Customers, Orders, Stock |
| **Supplier** | Yes | Profile, Products, Stock Orders |
| **Worker** | No (created by Owner) | Profile, Orders, Order History |
| **Customer** | Yes | Profile, Products, Cart, Orders & History |

**Key Rules & Integrity:**
- **Unique Email:** One unified `User` collection with a unique index on `email`. One email cannot exist under two roles.
- **Google OAuth:** New Google users go to **Complete Profile** (locked until done) to choose `Customer` or `Supplier` and enter role details. Owner/Workers can use Google login *only* if their email already exists in DB.
- **Deactivated Worker Guard:** `isActive` is checked on login (manual + Google) and on protected API routes.
- **Dual-layer RBAC:** Backend middleware checks JWT + role + ownership; frontend `ProtectedRoute` + Sidebar restrict views.
- **Pricing Model:** Single price structure per product:
  - `PPB` = Pieces per box (e.g., `12`)
  - `CPB` = Cost per box charged by Owner to shops (e.g., `₹120`)
  - `CPP` = Cost per piece (`CPB / PPB`, e.g., `₹10`)
  - `MRP` = Printed retail price per piece (e.g., `₹20`)
- **Stock Status:** `In stock` (`>= 100`), `Low stock` (`1–99`), `Out of stock` (`0`).
- **Owner Product Control:** Owner can Activate/Deactivate products.
- **Order Lifecycle (Customer → Owner → Worker):** `Pending` → `Accepted` → `On the way` → `Delivered` (Owner can also `Rejected`/`Cancelled` only while `Pending`).
  - Owner assigns an active worker (same region listed first; fallback to any active worker). Can reassign until `On the way`.
  - Atomic stock check (`stock >= qty`) on **Accept**, plus automatic `-qty` entry in `StockLedger`.
- **Restock Lifecycle (Owner → Supplier → Owner):** `Pending` → `Accepted` → `In transit` → `Delivered`.
  - Cannot revert status backwards after `Delivered`.
  - Owner clicks **Confirm Received**, enters actual boxes received per product, adds `+qty` to stock & `StockLedger`, and sets `isConfirmed: true` (one-time lock).
- **Stock Ledger:** Append-only history (no edit/delete). Manual adjustments require a reason.
- **Snapshots & IDs:** Orders & RestockOrders store price snapshots (`productName`, `companyName`, `cpb`, `ppb`) and human-readable sequential IDs (`ORD-1001`, `RST-1001`) via `Counter`.
- **Cart:** Stored in MongoDB per Customer. Customer Products page has search/company filter and disables `+ Add` at `0` stock.

## 3. Folder Structure

```text
Deep Sales Agency/
├── PROJECT_CONTEXT.md
├── client/                    # React 19 + Vite (existing template)
│   └── src/
│       ├── api/               # axios instance
│       ├── context/           # AuthContext
│       ├── components/        # Common (Navbar, Sidebar, ProtectedRoute, Toast, Pagination, ResetPassword)
│       ├── pages/
│       │   ├── auth/          # Login, Register, CompleteProfile
│       │   ├── owner/         # 7 sub-modules + details pages
│       │   ├── supplier/      # 3 sub-modules + details pages
│       │   ├── worker/        # 3 sub-modules + details pages
│       │   └── customer/      # 4 sub-modules + details pages
│       └── App.jsx
└── server/                    # Node + Express + MongoDB
    ├── server.js              # Entry point (env, DB connect, listen)
    ├── app.js                 # Express config, middleware, routes, error handler
    ├── .env / .env.example
    ├── uploads/               # Local image storage (gitignored)
    ├── config/
    │   └── db.js              # Mongoose connection
    ├── models/                # Counter, User, Product, Cart, Order, RestockOrder, StockLedger
    ├── middleware/            # authMiddleware, roleMiddleware, uploadMiddleware, errorMiddleware
    ├── utils/                 # generateOrderNo, stockHelper, seedOwner
    ├── controllers/           # auth, owner, supplier, worker, customer, product, order, stock
    └── routes/                # index.js + domain *.routes.js files
```

## 4. Build Plan & Status

- [x] Project requirements finalized & `PROJECT_CONTEXT.md` created
- [x] **Phase 1 — Server Setup:** `package.json`, `.env.example`, `config/db.js`
- [x] **Phase 2 — Models:** `Counter`, `User`, `Product`, `Cart`, `Order`, `RestockOrder`, `StockLedger`
- [x] **Phase 3 — Utils & Middleware:** `generateOrderNo`, `stockHelper`, `authMiddleware`, `roleMiddleware`, `uploadMiddleware`, `errorMiddleware`, `seedOwner`
- [x] **Phase 4 — Controllers & Routes:** `auth`, `owner`, `supplier`, `worker`, `customer`, `product`, `order`, `stock`, `routes/index.js`, `app.js`, `server.js`
- [x] **Phase 5 — Client Foundation:** packages, `api/`, `AuthContext`, `ProtectedRoute`, `Navbar`, `Sidebar`, `Login`, `Register`, `CompleteProfile`, `ResetPassword`
- [x] **Phase 6 — Role Modules:** Owner → Supplier → Worker → Customer (ALL 4 modules + `App.jsx` complete!)

## 5. Teaching & Workflow Notes

- Build **one file at a time**, explaining clearly how each file works like a teacher.
- Teach **Google OAuth from zero** when implementing backend verification (`authController`) and frontend login button (`@react-oauth/google`).
