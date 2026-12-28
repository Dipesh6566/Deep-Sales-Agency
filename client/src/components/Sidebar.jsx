import { NavLink } from "react-router-dom";
import {
  User,
  Package,
  Users,
  Factory,
  Store,
  ClipboardList,
  Warehouse,
  ShoppingCart,
  History,
  Truck,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";

// Navigation links per role (matches prompt requirements exactly)
const NAV_ITEMS = {
  owner: [
    { to: "/owner/profile", label: "Profile", icon: User },
    { to: "/owner/products", label: "Products", icon: Package },
    { to: "/owner/workers", label: "Workers", icon: Users },
    { to: "/owner/suppliers", label: "Suppliers", icon: Factory },
    { to: "/owner/customers", label: "Customers", icon: Store },
    { to: "/owner/orders", label: "Orders", icon: ClipboardList },
    { to: "/owner/stock", label: "Stock", icon: Warehouse },
  ],
  supplier: [
    { to: "/supplier/profile", label: "Profile", icon: User },
    { to: "/supplier/products", label: "Products", icon: Package },
    { to: "/supplier/stock-orders", label: "Stock Orders", icon: Truck },
  ],
  worker: [
    { to: "/worker/profile", label: "Profile", icon: User },
    { to: "/worker/orders", label: "Orders", icon: ClipboardList },
    { to: "/worker/history", label: "Order History", icon: History },
  ],
  customer: [
    { to: "/customer/profile", label: "Profile", icon: User },
    { to: "/customer/products", label: "Products", icon: Package },
    { to: "/customer/cart", label: "Cart", icon: ShoppingCart },
    { to: "/customer/orders", label: "Orders & History", icon: ClipboardList },
  ],
};

const Sidebar = ({ isOpen, onClose }) => {
  const { user } = useAuth();
  const links = NAV_ITEMS[user?.role] || [];

  return (
    <>
      <div
        className={`sidebar-overlay ${isOpen ? "show" : ""}`}
        onClick={onClose}
      />
      <aside className={`sidebar ${isOpen ? "open" : ""}`}>
        {links.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={onClose}
              className={({ isActive }) =>
                `sidebar-link ${isActive ? "active" : ""}`
              }
            >
              <Icon size={18} />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </aside>
    </>
  );
};

export default Sidebar;
