import { Routes, Route, Navigate } from "react-router-dom";
import ProtectedRoute, { getHomeRoute } from "./components/ProtectedRoute";
import Layout from "./components/Layout";
import { useAuth } from "./context/AuthContext";

// Auth Pages
import Login from "./pages/auth/Login";
import Register from "./pages/auth/Register";
import CompleteProfile from "./pages/auth/CompleteProfile";

// Module 1: Owner
import OwnerProfile from "./pages/owner/OwnerProfile";
import OwnerProducts from "./pages/owner/OwnerProducts";
import OwnerProductDetails from "./pages/owner/OwnerProductDetails";
import OwnerWorkers from "./pages/owner/OwnerWorkers";
import OwnerSuppliers from "./pages/owner/OwnerSuppliers";
import OwnerSupplierDetails from "./pages/owner/OwnerSupplierDetails";
import OwnerCustomers from "./pages/owner/OwnerCustomers";
import OwnerCustomerDetails from "./pages/owner/OwnerCustomerDetails";
import OwnerOrders from "./pages/owner/OwnerOrders";
import OwnerOrderDetails from "./pages/owner/OwnerOrderDetails";
import OwnerStock from "./pages/owner/OwnerStock";

// Module 2: Supplier
import SupplierProfile from "./pages/supplier/SupplierProfile";
import SupplierProducts from "./pages/supplier/SupplierProducts";
import SupplierProductDetails from "./pages/supplier/SupplierProductDetails";
import SupplierStockOrders from "./pages/supplier/SupplierStockOrders";
import SupplierStockOrderDetails from "./pages/supplier/SupplierStockOrderDetails";

// Module 3: Worker
import WorkerProfile from "./pages/worker/WorkerProfile";
import WorkerOrders from "./pages/worker/WorkerOrders";
import WorkerHistory from "./pages/worker/WorkerHistory";
import WorkerOrderDetails from "./pages/worker/WorkerOrderDetails";

// Module 4: Customer
import CustomerProfile from "./pages/customer/CustomerProfile";
import CustomerProducts from "./pages/customer/CustomerProducts";
import CustomerCart from "./pages/customer/CustomerCart";
import CustomerOrders from "./pages/customer/CustomerOrders";
import CustomerOrderDetails from "./pages/customer/CustomerOrderDetails";

const RootRedirect = () => {
  const { user, loading } = useAuth();
  if (loading) return <div className="loading-screen">Loading Deep Sales Agency...</div>;
  return <Navigate to={getHomeRoute(user)} replace />;
};

function App() {
  return (
    <Routes>
      {/* Public & Onboarding Routes */}
      <Route path="/" element={<RootRedirect />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/complete-profile" element={<CompleteProfile />} />

      {/* Module 1: Owner */}
      <Route element={<ProtectedRoute allowedRoles={["owner"]} />}>
        <Route element={<Layout />}>
          <Route path="/owner/profile" element={<OwnerProfile />} />
          <Route path="/owner/products" element={<OwnerProducts />} />
          <Route path="/owner/products/:id" element={<OwnerProductDetails />} />
          <Route path="/owner/workers" element={<OwnerWorkers />} />
          <Route path="/owner/suppliers" element={<OwnerSuppliers />} />
          <Route path="/owner/suppliers/:id" element={<OwnerSupplierDetails />} />
          <Route path="/owner/customers" element={<OwnerCustomers />} />
          <Route path="/owner/customers/:id" element={<OwnerCustomerDetails />} />
          <Route path="/owner/orders" element={<OwnerOrders />} />
          <Route path="/owner/orders/:id" element={<OwnerOrderDetails />} />
          <Route path="/owner/stock" element={<OwnerStock />} />
        </Route>
      </Route>

      {/* Module 2: Supplier */}
      <Route element={<ProtectedRoute allowedRoles={["supplier"]} />}>
        <Route element={<Layout />}>
          <Route path="/supplier/profile" element={<SupplierProfile />} />
          <Route path="/supplier/products" element={<SupplierProducts />} />
          <Route path="/supplier/products/:id" element={<SupplierProductDetails />} />
          <Route path="/supplier/stock-orders" element={<SupplierStockOrders />} />
          <Route path="/supplier/stock-orders/:id" element={<SupplierStockOrderDetails />} />
        </Route>
      </Route>

      {/* Module 3: Worker */}
      <Route element={<ProtectedRoute allowedRoles={["worker"]} />}>
        <Route element={<Layout />}>
          <Route path="/worker/profile" element={<WorkerProfile />} />
          <Route path="/worker/orders" element={<WorkerOrders />} />
          <Route path="/worker/history" element={<WorkerHistory />} />
          <Route path="/worker/orders/:id" element={<WorkerOrderDetails />} />
        </Route>
      </Route>

      {/* Module 4: Customer */}
      <Route element={<ProtectedRoute allowedRoles={["customer"]} />}>
        <Route element={<Layout />}>
          <Route path="/customer/profile" element={<CustomerProfile />} />
          <Route path="/customer/products" element={<CustomerProducts />} />
          <Route path="/customer/cart" element={<CustomerCart />} />
          <Route path="/customer/orders" element={<CustomerOrders />} />
          <Route path="/customer/orders/:id" element={<CustomerOrderDetails />} />
        </Route>
      </Route>

      {/* Fallback */}
      <Route path="*" element={<RootRedirect />} />
    </Routes>
  );
}

export default App;
