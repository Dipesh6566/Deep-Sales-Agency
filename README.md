<div align="center">

# 💧 Deep Sales Agency

### Full-Stack B2B Wholesale Distribution & Supply Chain Platform

*Digitising a real family-run wholesale water bottle & cold drinks business (Bisleri, Thums Up, Fanta & more) into a role-driven, audit-ready MERN application.*

<br />

[![React](https://img.shields.io/badge/React-19.3-61DAFB?style=for-the-badge&logo=react&logoColor=0b1120)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-8.4-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vite.dev/)
[![Node.js](https://img.shields.io/badge/Node.js-ESM-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![Express](https://img.shields.io/badge/Express-4.21-000000?style=for-the-badge&logo=express&logoColor=white)](https://expressjs.com/)
[![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose_8.9-47A248?style=for-the-badge&logo=mongodb&logoColor=white)](https://www.mongodb.com/)
[![Google OAuth](https://img.shields.io/badge/Google_OAuth-2.0_ID_Token-4285F4?style=for-the-badge&logo=google&logoColor=white)](https://developers.google.com/identity)
[![JWT](https://img.shields.io/badge/Auth-JWT_+_RBAC-3730A3?style=for-the-badge&logo=jsonwebtokens&logoColor=white)](https://jwt.io/)

<br />

[Overview](#-overview) •
[Architecture](#-architecture--lifecycles) •
[Role Matrix](#-4-role-module-matrix) •
[Engineering Highlights](#-engineering-highlights) •
[Pricing Model](#-pricing-model) •
[Tech Stack](#-tech-stack) •
[API Reference](#-api-reference) •
[Setup Guide](#-local-setup-guide)

<br />

[![GitHub Repo](https://img.shields.io/badge/GitHub-Deep--Sales--Agency-181717?style=flat-square&logo=github)](https://github.com/Dipesh6566/Deep-Sales-Agency)
[![License: MIT](https://img.shields.io/badge/License-MIT-2563eb?style=flat-square)](#license)

</div>

---

## 📖 Overview

### The Problem
Local wholesale beverage distributors run high-volume, razor-thin-margin operations across **suppliers, warehouse inventory, delivery workers, and retail shopkeepers**. When managed via phone calls, WhatsApp messages, and paper ledgers, businesses constantly hit:
- **Oversold inventory** from uncoordinated phone orders.
- **Unverified cash collections** and unclear delivery ownership.
- **Zero audit trail** for stock-ins, manual adjustments, or restock discrepancies.
- **Price drift** when historical orders don't lock the price charged on the day of purchase.

### The Solution
**Deep Sales Agency (DSA)** replaces informal manual workflows with a **4-role, end-to-end B2B web platform** built on the MERN stack. Every stakeholder operates inside a dedicated, permission-scoped workspace—from **Supplier** product submission and restock fulfillment, to **Owner** inventory control and dispatch, to **Worker** last-mile cash delivery, to **Customer** browsing and persistent cart ordering.

---

## 🏗 Architecture & Lifecycles

### 1. System Architecture & Auth Flow

Both manual email/password login and Google OAuth converge on the same server-issued **JWT** and unified MongoDB `User` collection. New Google users are routed through a mandatory **Complete Profile** gate before accessing any role module.

```mermaid
flowchart LR
    subgraph Client["Frontend — React 19 + Vite (client/)"]
        UI["4 Role Workspaces\n(Owner · Supplier · Worker · Customer)"]
        GBtn["@react-oauth/google\n(ID Token Sign-In)"]
        Axios["Axios Instance\n(withCredentials + JWT)"]
    end

    subgraph Server["Backend — Express 4 + ESM (server/)"]
        AuthMW["Auth & RBAC Middleware\n(protect · requireCompleteProfile · role)"]
        API["8 Domain Route Modules\n(/api/auth · /owner · /supplier · /worker\n/customer · /products · /orders · /stock)"]
        Upload["Multer Upload Middleware\n(local /uploads or Cloudinary)"]
        GVerify["google-auth-library\n(Server-Side ID Token Verification)"]
    end

    subgraph Data["Persistence Layer"]
        DB[("MongoDB\n7 Mongoose Models")]
        Img["Image Storage\n(Local Disk / Cloudinary)"]
    end

    UI --> Axios
    GBtn -->|"Google ID Token"| API
    API --> GVerify
    GVerify -->|"Verified email + googleId"| DB
    Axios -->|"Cookie / Bearer JWT"| AuthMW
    AuthMW --> API
    API --> DB
    API --> Upload --> Img
```

### 2. Order & Restock State Machines

#### Customer Order Lifecycle (`Customer → Owner → Worker`)

```mermaid
stateDiagram-v2
    [*] --> Pending: Customer places order from Cart
    Pending --> Accepted: Owner accepts\n(Atomic $gte stock deduction + Ledger -qty)
    Pending --> Rejected: Owner rejects (reason required)
    Accepted --> OnTheWay: Assigned Worker starts delivery
    OnTheWay --> Delivered: Worker delivers & records cash collected
    Delivered --> [*]
    Rejected --> [*]

    note right of Accepted
      Owner assigns active Worker
      (same region listed first).
      Reassignable until On the way.
    end note
```

#### Supplier Restock Lifecycle (`Owner → Supplier → Owner`)

```mermaid
stateDiagram-v2
    [*] --> Pending: Owner creates Restock Order (RST-xxxx)
    Pending --> Accepted: Supplier accepts
    Accepted --> InTransit: Supplier marks In transit
    InTransit --> Delivered: Supplier marks Delivered\n(cannot revert backwards)
    Delivered --> Confirmed: Owner confirms actual boxes received\n(+qty stock & Ledger · isConfirmed lock)
    Confirmed --> [*]
```

---

## 🧩 4-Role Module Matrix

| Role | Self-Register? | Sub-Modules | Key Capabilities |
| :--- | :---: | :--- | :--- |
| **👑 Owner** | No *(seeded via `seed:owner`)* | Profile, Products, Workers, Suppliers, Customers, Orders, Stock | Full operational control: view/edit/activate-deactivate products, create/manage/activate-deactivate delivery workers, browse suppliers & customers with detail drill-downs, accept/reject orders with atomic stock checks, assign/reassign workers (same-region prioritized), create restock orders, confirm actual received quantities (one-time lock), perform manual stock adjustments with mandatory reasons, and audit the append-only `StockLedger`. |
| **🏭 Supplier** | Yes | Profile, Products, Stock Orders | Manage business profile (`companyName`, `companyDistrict`), add and update wholesale products with photos and pricing (`PPB`, `CPB`, `MRP`), view incoming restock orders (`RST-xxxx`), and advance fulfillment statuses (`Pending → Accepted → In transit → Delivered`). |
| **🚚 Worker** | No *(created by Owner)* | Profile, Orders, Order History | View profile (including `joinDate`, `bloodGroup`, `region`), inspect active assigned orders scoped strictly to ownership, transition deliveries (`On the way → Delivered`), record exact cash `amountCollected`, and review completed delivery history. |
| **🏪 Customer** | Yes | Profile, Products, Cart, Orders & History | Manage shop profile (`shopName`, `shopAddress`, `region`), search and filter active wholesale products by company (`+ Add` disabled at `0` stock), persist quantities inside a MongoDB-backed cart, place orders (`ORD-xxxx`), and track full order status and history. |

---

## ⚡ Engineering Highlights

Designed to reflect production engineering discipline rather than a basic CRUD demo:

1. **Unified `User` Collection with Cross-Role Unique Email**
   - A single MongoDB `User` collection enforces a unique lowercase index on `email`, making it impossible for the same email to exist under two conflicting roles.
   - New Google OAuth users enter with `role: "pending"` and `isProfileComplete: false`, locking them to `/complete-profile` until they choose `Customer` or `Supplier` and complete role-specific fields. Owners and Workers may use Google Sign-In *only* if their email already exists in the database.

2. **Dual-Layer RBAC & Ownership Guards**
   - **Backend:** Express middleware chains (`protect` → `requireCompleteProfile` → role guards) validate JWT signatures, role membership, and record-level ownership (e.g., Workers can only view/update orders assigned to them; Customers can only access their own orders and cart).
   - **Frontend:** `ProtectedRoute` components and role-aware `Sidebar` navigation mirror backend boundaries across all 4 workspaces.

3. **Deactivated Worker Guard**
   - When the Owner toggles a worker inactive (`isActive: false`), login is blocked for **both manual and Google OAuth**, and existing sessions are rejected on protected API routes immediately.

4. **Atomic Stock Deduction (`$gte`) with Rollback & Append-Only `StockLedger`**
   - Accepting an order performs an atomic conditional update verifying `stock >= qty` to prevent race-condition overselling—rolling back cleanly if any line item fails.
   - Every inventory mutation (order acceptance, restock confirmation, manual adjustment) writes an immutable entry to `StockLedger` with `change`, `stockAfter`, `reason`, `madeBy`, `referenceType`, and `referenceId`. There are intentionally **no `PUT` or `DELETE` endpoints** on the ledger.

5. **Price Snapshots & Sequential Human-Readable IDs**
   - `Order` and `RestockOrder` documents embed point-in-time snapshots (`productName`, `companyName`, `cpb`, `ppb`) so future price edits never corrupt historical invoices.
   - Atomic `Counter` documents generate clean sequential business identifiers starting from `1001` (`ORD-1001`, `RST-1001`).

6. **One-Time Restock Confirmation Lock**
   - When confirming a delivered restock order, the Owner enters actual `receivedBoxes` per product (handling short shipments accurately). The server credits stock + writes the ledger and sets `isConfirmed: true` to guarantee idempotency against double-counting.

7. **Local-First, Cloudinary-Ready Image Storage**
   - `uploadMiddleware.js` defaults to `STORAGE_MODE=local` (writing to `server/uploads/` and serving via `/uploads/...`) and is structured to swap cleanly to `STORAGE_MODE=cloudinary` for cloud deployments without modifying controllers or UI components.

8. **MongoDB-Backed Persistent Cart**
   - Customer carts live in MongoDB (one `Cart` document per customer) rather than fragile `localStorage`, ensuring seamless cart continuity across devices and sessions.

9. **Executive B2B CSS Design System**
   - Zero heavy UI framework bloat—crafted with a custom, high-contrast light-mode design system (`client/src/index.css`) featuring glassmorphic sticky navigation, architectural auth backdrop, tabular numeric alignment (`tabular-nums`) for pricing & ledgers, sticky-header data tables with scroll shadows, unified `:focus-visible` accessibility rings, `prefers-reduced-motion` support, and responsive breakpoints at `<= 900px` and `<= 600px`.

---

## 💰 Pricing Model

Every wholesale product uses a single, transparent box-to-piece pricing model. **`CPP`** (Cost Per Piece) is automatically calculated and rounded to 2 decimal places inside a Mongoose `pre("validate")` hook (`cpb / ppb`).

### Example: Bisleri 1L Case

| Metric | Abbreviation | Description | Bisleri Example |
| :--- | :---: | :--- | :---: |
| **Pieces Per Box** | `PPB` | Number of bottles/cans inside one wholesale box (min `1`) | `12` pcs |
| **Cost Per Box** | `CPB` | Wholesale price charged by Owner to retail shops | `₹120` |
| **Cost Per Piece** | `CPP` | Auto-computed unit cost (`CPB ÷ PPB`) | `₹10.00` |
| **Max Retail Price** | `MRP` | Printed retail price per piece (retailer margin reference) | `₹20` *(+₹10 margin/pc)* |

### Stock Status Thresholds *(Mongoose Virtual `stockStatus`)*

| Status | Box Count | UI Badge |
| :--- | :---: | :--- |
| **In stock** | `>= 100` boxes | Green (`badge-success`) |
| **Low stock** | `1 – 99` boxes | Amber (`badge-warning`) |
| **Out of stock** | `0` boxes | Red (`badge-danger`, `+ Add` disabled) |

---

## 🛠 Tech Stack

All versions verified directly from [`server/package.json`](./server/package.json) and [`client/package.json`](./client/package.json).

| Layer | Technology | Version | Purpose |
| :--- | :--- | :--- | :--- |
| **Frontend** | `react` / `react-dom` | `^19.3.1` | Component-based SPA UI |
| **Build Tool** | `vite` | `^8.4.5` | Fast HMR dev server & production bundler |
| **Routing** | `react-router-dom` | `^7.18.8` | 4-role client routing & `ProtectedRoute` |
| **HTTP Client** | `axios` | `^1.23.0` | API instance with auth interceptors |
| **Google OAuth (UI)** | `@react-oauth/google` | `^0.13.5` | Google Sign-In button & ID token retrieval |
| **Icons & Toasts** | `lucide-react` / `react-hot-toast` | `^1.96.0` / `^2.6.1` | Crisp UI icons & toast notifications |
| **Backend** | `express` | `^4.21.2` | REST API server (ES Modules) |
| **Database / ODM** | `mongoose` (MongoDB) | `^8.9.5` | Schema validation, hooks, indexes & virtuals |
| **Auth & Security** | `jsonwebtoken` / `bcryptjs` | `^9.0.2` / `^2.4.3` | JWT signing & salted password hashing |
| **Google OAuth (API)** | `google-auth-library` | `^9.15.1` | Server-side ID token verification |
| **File Uploads** | `multer` | `^1.4.5-lts.1` | Multipart image handling (`profilePhoto`, `photo`) |
| **Middleware** | `cors` / `cookie-parser` / `dotenv` | `^2.8.5` / `^1.4.7` / `^16.4.7` | CORS, HTTP-only cookies & env config |
| **Dev Tooling** | `nodemon` / `eslint` | `^3.1.9` / `^10.17.0` | Auto-reload backend & code linting |

---

## 🗄 Data Models (7 Mongoose Schemas)

| Model | Collection Role & Key Fields |
| :--- | :--- |
| **`Counter`** | Atomic sequence generator (`_id`: `"order"` \| `"restock"`, `seq` starting at `1000` → first ID `1001`). |
| **`User`** | Unified accounts: `name`, `email` *(unique, lowercase)*, `password` *(`select: false`, bcrypt)*, `phone` *(10-digit regex)*, `role` *(`owner` \| `supplier` \| `worker` \| `customer` \| `pending`)*, `profilePhoto`, `authProvider` *(`local` \| `google`)*, `googleId`, `isProfileComplete`, `isActive`, plus role fields (`ownerAddress`, `companyName`, `companyDistrict`, `joinDate`, `bloodGroup`, `shopName`, `shopAddress`, `region`). |
| **`Product`** | `name`, `photo`, `supplier` *(ref `User`)*, `companyName`, `ppb` *(min 1)*, `cpb`, `cpp` *(auto-calculated `cpb / ppb`)*, `mrp`, `stock` *(min 0)*, `isActive`, virtual `stockStatus`. |
| **`Cart`** | Persistent customer basket: `customer` *(ref `User`, unique)*, `items[]` (`product` ref `Product`, `boxes` min `1`). |
| **`Order`** | `orderNumber` *(`ORD-xxxx`, unique)*, `customer`, `shopName`, `shopAddress`, `region` *(`North` \| `South` \| `East` \| `West`)*, `items[]` snapshot, `totalBoxes`, `totalAmount`, `amountCollected`, `status` *(`Pending` \| `Accepted` \| `On the way` \| `Delivered` \| `Rejected`)*, `rejectionReason`, `assignedWorker`, timestamps (`acceptedAt`, `dispatchedAt`, `deliveredAt`). Indexed on `{status, region, createdAt}`, `{customer, createdAt}`, `{assignedWorker, status}`. |
| **`RestockOrder`** | `orderNumber` *(`RST-xxxx`, unique)*, `supplier`, `createdBy`, `items[]` snapshot (`orderedBoxes`, `receivedBoxes`), `totalBoxes`, `totalAmount`, `status` *(`Pending` \| `Accepted` \| `In transit` \| `Delivered`)*, `deliveryDate`, `isConfirmed` *(one-time lock)*, `confirmedAt`, `confirmedBy`. Indexed on `{supplier, createdAt}`, `{status, isConfirmed}`. |
| **`StockLedger`** | Append-only audit log: `product`, `productName`, `change`, `reason` *(required)*, `stockAfter` *(min 0)*, `madeBy`, `madeByName`, `referenceType` *(`order` \| `restock` \| `manual`)*, `referenceId`. Indexed on `{product, createdAt}`, `{createdAt}`. |

---

## 📡 API Reference

All routes except `GET /api/health` and public `/api/auth/*` endpoints require a valid JWT (`protect`) and completed onboarding (`requireCompleteProfile`).

<details>
<summary><strong>🩺 Health & 🔐 Authentication (<code>/api/health</code>, <code>/api/auth</code>)</strong></summary>

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | Health check response |
| `POST` | `/api/auth/register` | Public | Register a new `customer` or `supplier` |
| `POST` | `/api/auth/login` | Public | Email & password login |
| `POST` | `/api/auth/google` | Public | Verify Google ID token & login / onboard |
| `POST` | `/api/auth/logout` | Public | Clear auth session / cookie |
| `GET` | `/api/auth/me` | Protected | Fetch currently authenticated user |
| `POST` | `/api/auth/complete-profile` | Protected | Complete role & profile for new Google user |
| `PUT` | `/api/auth/reset-password` | Protected | Update authenticated user's password |

</details>

<details>
<summary><strong>👑 Owner Administration (<code>/api/owner</code>)</strong></summary>

*Middleware: `protect` + `requireCompleteProfile` + `owner`*

| Method | Endpoint | Upload | Description |
| :--- | :--- | :--- | :--- |
| `PUT` | `/api/owner/profile` | `profilePhoto` | Update owner profile |
| `GET` | `/api/owner/workers` | — | List all workers |
| `POST` | `/api/owner/workers` | `profilePhoto` | Create a new delivery worker |
| `PUT` | `/api/owner/workers/:id` | `profilePhoto` | Update worker details |
| `PATCH` | `/api/owner/workers/:id/toggle-active` | — | Activate / deactivate worker |
| `GET` | `/api/owner/suppliers` | — | List all suppliers |
| `GET` | `/api/owner/suppliers/:id` | — | Supplier details & products |
| `GET` | `/api/owner/customers` | — | List all customers |
| `GET` | `/api/owner/customers/:id` | — | Customer details |

</details>

<details>
<summary><strong>🏭 Supplier (<code>/api/supplier</code>) & 🚚 Worker (<code>/api/worker</code>)</strong></summary>

| Method | Endpoint | Access | Upload | Description |
| :--- | :--- | :--- | :--- | :--- |
| `PUT` | `/api/supplier/profile` | `supplier` | `profilePhoto` | Update supplier profile |
| `PUT` | `/api/worker/profile` | `worker` | `profilePhoto` | Update worker profile |

</details>

<details>
<summary><strong>🏪 Customer & Persistent Cart (<code>/api/customer</code>)</strong></summary>

*Middleware: `protect` + `requireCompleteProfile` + `customer`*

| Method | Endpoint | Upload | Description |
| :--- | :--- | :--- | :--- |
| `PUT` | `/api/customer/profile` | `profilePhoto` | Update customer shop profile |
| `GET` | `/api/customer/cart` | — | Get MongoDB-backed cart |
| `PUT` | `/api/customer/cart/item` | — | Add or update cart item box quantity |
| `DELETE` | `/api/customer/cart/item/:productId` | — | Remove a single item from cart |
| `DELETE` | `/api/customer/cart` | — | Clear entire cart |

</details>

<details>
<summary><strong>📦 Products Catalog (<code>/api/products</code>)</strong></summary>

| Method | Endpoint | Access | Upload | Description |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/products` | `owner`, `supplier`, `customer` | — | List & filter products |
| `GET` | `/api/products/:id` | `owner`, `supplier`, `customer` | — | Get single product details |
| `POST` | `/api/products` | `supplier` | `photo` | Create a new wholesale product |
| `PUT` | `/api/products/:id` | `supplier`, `owner` | `photo` | Update product details / pricing |
| `PATCH` | `/api/products/:id/toggle-active` | `owner` | — | Activate / deactivate product |

</details>

<details>
<summary><strong>🛒 Orders & Delivery Workflow (<code>/api/orders</code>)</strong></summary>

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/orders` | `customer` | Place order from MongoDB cart (`ORD-xxxx`) |
| `GET` | `/api/orders` | `owner`, `worker`, `customer` | List orders (role & ownership scoped) |
| `GET` | `/api/orders/:id` | `owner`, `worker`, `customer` | Order details (role & ownership scoped) |
| `PATCH` | `/api/orders/:id/accept` | `owner` | Accept order (atomic stock deduction + ledger) |
| `PATCH` | `/api/orders/:id/reject` | `owner` | Reject pending order with reason |
| `PATCH` | `/api/orders/:id/assign-worker` | `owner` | Assign or reassign delivery worker |
| `PATCH` | `/api/orders/:id/start-delivery` | `worker` | Mark assigned order `On the way` |
| `PATCH` | `/api/orders/:id/deliver` | `worker` | Mark `Delivered` & record cash collected |

</details>

<details>
<summary><strong>📊 Stock, Restock Orders & Append-Only Ledger (<code>/api/stock</code>)</strong></summary>

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/stock/restock-orders` | `owner` | Create supplier restock order (`RST-xxxx`) |
| `GET` | `/api/stock/restock-orders` | `owner`, `supplier` | List restock orders |
| `GET` | `/api/stock/restock-orders/:id` | `owner`, `supplier` | Get restock order details |
| `PATCH` | `/api/stock/restock-orders/:id/status` | `supplier` | Advance restock status (no revert past `Delivered`) |
| `POST` | `/api/stock/restock-orders/:id/confirm-received` | `owner` | Confirm actual received qty (one-time lock, `+qty` + ledger) |
| `GET` | `/api/stock/ledger` | `owner` | View append-only stock ledger *(no `PUT`/`DELETE`)* |
| `POST` | `/api/stock/adjust` | `owner` | Manual stock adjustment with mandatory reason |

</details>

---

## 🧭 Frontend Routes

<details>
<summary><strong>View All SPA Routes (<code>client/src/App.jsx</code>)</strong></summary>

- **Public & Onboarding:** `/` (`RootRedirect`), `/login`, `/register`, `/complete-profile`, `*` (fallback redirect)
- **Owner (`allowedRoles=["owner"]`):** `/owner/profile`, `/owner/products`, `/owner/products/:id`, `/owner/workers`, `/owner/suppliers`, `/owner/suppliers/:id`, `/owner/customers`, `/owner/customers/:id`, `/owner/orders`, `/owner/orders/:id`, `/owner/stock`
- **Supplier (`allowedRoles=["supplier"]`):** `/supplier/profile`, `/supplier/products`, `/supplier/products/:id`, `/supplier/stock-orders`, `/supplier/stock-orders/:id`
- **Worker (`allowedRoles=["worker"]`):** `/worker/profile`, `/worker/orders`, `/worker/history`, `/worker/orders/:id`
- **Customer (`allowedRoles=["customer"]`):** `/customer/profile`, `/customer/products`, `/customer/cart`, `/customer/orders`, `/customer/orders/:id`

</details>

---

## 📂 Project Structure

```text
Deep Sales Agency/
├── PROJECT_CONTEXT.md                # Living architectural & milestone notes
├── README.md                         # You are here
├── client/                           # React 19 + Vite SPA
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js
│   ├── eslint.config.js
│   ├── public/
│   │   ├── favicon.svg
│   │   └── icons.svg
│   └── src/
│       ├── main.jsx
│       ├── App.jsx                   # Role-gated routes
│       ├── index.css                 # Executive B2B design system
│       ├── api/
│       │   └── axios.js              # Preconfigured API client
│       ├── context/
│       │   └── AuthContext.jsx       # Global auth state & helpers
│       ├── components/
│       │   ├── Layout.jsx
│       │   ├── Navbar.jsx
│       │   ├── Sidebar.jsx
│       │   ├── ProtectedRoute.jsx
│       │   ├── Pagination.jsx
│       │   └── ResetPasswordModal.jsx
│       └── pages/
│           ├── auth/                 # Login, Register, CompleteProfile
│           ├── owner/                # 11 pages (7 modules + detail views)
│           ├── supplier/             # 5 pages (3 modules + detail views)
│           ├── worker/               # 4 pages (Orders, History, Profile, Detail)
│           └── customer/             # 5 pages (Products, Cart, Orders, Profile, Detail)
└── server/                           # Node.js + Express + MongoDB (ESM)
    ├── server.js                     # Entry point (env, DB connect, listen)
    ├── app.js                        # Express middleware, routes & error handler
    ├── package.json
    ├── .env.example
    ├── config/
    │   └── db.js                     # Mongoose connection
    ├── models/                       # Counter, User, Product, Cart, Order, RestockOrder, StockLedger
    ├── middleware/                   # authMiddleware, roleMiddleware, uploadMiddleware, errorMiddleware
    ├── controllers/                  # auth, owner, supplier, worker, customer, product, order, stock
    ├── routes/                       # index.js + 8 domain *.routes.js files
    └── utils/                        # generateOrderNo, stockHelper, seedOwner
```

---

## 🚀 Local Setup Guide

### 1. Prerequisites
- **Node.js** `v18+` and **npm** `v9+`
- **MongoDB** (local instance or [MongoDB Atlas](https://www.mongodb.com/atlas) free cluster)
- *(Optional for Google Login)* A **Google Cloud OAuth 2.0 Web Client ID**

### 2. Clone the Repository

```bash
git clone https://github.com/Dipesh6566/Deep-Sales-Agency.git
cd Deep-Sales-Agency
```

### 3. Configure the Backend (`server/`)

```bash
cd server
npm install
cp .env.example .env
```

Update `server/.env` with your own values (never commit real secrets):

```env
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:5173

MONGO_URI=mongodb://127.0.0.1:27017/deep-sales-agency
JWT_SECRET=<generate-a-long-random-secret>
JWT_EXPIRES_IN=7d

GOOGLE_CLIENT_ID=<your-google-oauth-client-id>.apps.googleusercontent.com

# Image storage: "local" for development, "cloudinary" for production
STORAGE_MODE=local
CLOUDINARY_CLOUD_NAME=<your-cloudinary-cloud-name>
CLOUDINARY_API_KEY=<your-cloudinary-api-key>
CLOUDINARY_API_SECRET=<your-cloudinary-api-secret>

# Initial Owner seed credentials (used once by npm run seed:owner)
SEED_OWNER_NAME=Owner Name
SEED_OWNER_EMAIL=owner@example.com
SEED_OWNER_PHONE=9999999999
SEED_OWNER_PASSWORD=<strong-initial-password>
SEED_OWNER_ADDRESS=Warehouse Address, City
```

Seed the Owner account into MongoDB:

```bash
npm run seed:owner
```

### 4. Configure the Frontend (`client/`)

```bash
cd ../client
npm install
```

Create `client/.env` with placeholders pointing to your backend:

```env
VITE_API_URL=http://localhost:5000/api
VITE_SERVER_URL=http://localhost:5000
VITE_GOOGLE_CLIENT_ID=<your-google-oauth-client-id>.apps.googleusercontent.com
```

### 5. Google OAuth Cloud Console Setup *(Optional)*
1. Go to [Google Cloud Console](https://console.cloud.google.com/) → **APIs & Services → Credentials**.
2. Create an **OAuth 2.0 Client ID** of type **Web application**.
3. Under **Authorized JavaScript origins**, add `http://localhost:5173`.
4. Copy the exact same Client ID into both `server/.env` (`GOOGLE_CLIENT_ID`) and `client/.env` (`VITE_GOOGLE_CLIENT_ID`).

### 6. Run Both Servers

Open two terminals from the repo root:

```bash
# Terminal 1 — Backend API (http://localhost:5000)
cd server
npm run dev
```

```bash
# Terminal 2 — Frontend SPA (http://localhost:5173)
cd client
npm run dev
```

**Other useful scripts:**
- Server: `npm start` *(production start)* · `npm run seed:owner` *(seed Owner account)*
- Client: `npm run build` *(Vite production build)* · `npm run preview` *(preview built bundle)* · `npm run lint` *(ESLint check)*

### 7. Switching to Cloudinary for Deployment
1. Create a free [Cloudinary](https://cloudinary.com/) account and copy your credentials.
2. In your production environment, set `STORAGE_MODE=cloudinary` along with `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET`.
3. No controller or frontend component changes are required—uploads transparently switch from local disk (`server/uploads/`) to Cloudinary.

---

## 👨‍💻 Author & License

<div align="center">

Built with real-world domain empathy and full-stack engineering rigor by **Dipesh Patel**

[![GitHub](https://img.shields.io/badge/GitHub-Dipesh6566-181717?style=for-the-badge&logo=github)](https://github.com/Dipesh6566)
[![Repository](https://img.shields.io/badge/Repo-Deep--Sales--Agency-2563eb?style=for-the-badge&logo=git&logoColor=white)](https://github.com/Dipesh6566/Deep-Sales-Agency)

</div>

### License
This project is released under the [MIT License](https://opensource.org/licenses/MIT).
