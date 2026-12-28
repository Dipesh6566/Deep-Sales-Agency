import { useEffect, useState, useCallback } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import api from "../../api/axios";
import Pagination from "../../components/Pagination";

const STATUSES = ["Pending", "Accepted", "On the way", "Delivered", "Rejected"];
const REGIONS = ["North", "South", "East", "West"];

export const getOrderStatusBadge = (status) => {
  switch (status) {
    case "Delivered":
      return "badge-success";
    case "On the way":
    case "Accepted":
      return "badge-info";
    case "Rejected":
      return "badge-danger";
    default:
      return "badge-warning";
  }
};

const OwnerOrders = () => {
  const [orders, setOrders] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  const [filters, setFilters] = useState({
    status: "",
    region: "",
    date: "",
    shop: "",
  });

  const fetchOrders = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page, limit: 10 });
      if (filters.status) params.append("status", filters.status);
      if (filters.region) params.append("region", filters.region);
      if (filters.date) params.append("date", filters.date);
      if (filters.shop.trim()) params.append("shop", filters.shop.trim());

      const { data } = await api.get(`/orders?${params.toString()}`);
      setOrders(data.orders);
      setPagination(data.pagination);
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to load orders");
    } finally {
      setLoading(false);
    }
  }, [page, filters]);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  const updateFilter = (key, value) => {
    setPage(1); // Reset to page 1 when filters change
    setFilters((prev) => ({ ...prev, [key]: value }));
  };

  const resetFilters = () => {
    setPage(1);
    setFilters({ status: "", region: "", date: "", shop: "" });
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Orders</h1>
          <p className="page-subtitle">Review, accept, reject, and assign deliveries</p>
        </div>
      </div>

      {/* Combinable Search & Filters */}
      <div className="filter-bar">
        <input
          type="text"
          className="form-control"
          placeholder="Search shop name..."
          value={filters.shop}
          onChange={(e) => updateFilter("shop", e.target.value)}
        />
        <select
          className="form-control"
          value={filters.status}
          onChange={(e) => updateFilter("status", e.target.value)}
        >
          <option value="">All Statuses</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
        <select
          className="form-control"
          value={filters.region}
          onChange={(e) => updateFilter("region", e.target.value)}
        >
          <option value="">All Regions</option>
          {REGIONS.map((r) => (
            <option key={r} value={r}>{r}</option>
          ))}
        </select>
        <input
          type="date"
          className="form-control"
          value={filters.date}
          onChange={(e) => updateFilter("date", e.target.value)}
        />
        <button type="button" className="btn btn-outline btn-sm" onClick={resetFilters}>
          Clear
        </button>
      </div>

      {loading ? (
        <div className="empty-state">Loading orders...</div>
      ) : orders.length === 0 ? (
        <div className="empty-state">No orders match your filters.</div>
      ) : (
        <div className="card-grid">
          {orders.map((o) => (
            <div className="card" key={o._id}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div className="card-title">{o.orderNumber}</div>
                <span className={`badge ${getOrderStatusBadge(o.status)}`}>{o.status}</span>
              </div>
              <div className="info-row">
                <span className="info-label">Shop</span>
                <span className="info-value">{o.shopName}</span>
              </div>
              <div className="info-row">
                <span className="info-label">Customer</span>
                <span className="info-value">{o.customer?.name || "—"}</span>
              </div>
              <div className="info-row">
                <span className="info-label">Number</span>
                <span className="info-value">{o.customer?.phone || "—"}</span>
              </div>
              <div className="info-row">
                <span className="info-label">Region</span>
                <span className="info-value">{o.region}</span>
              </div>
              <Link to={`/owner/orders/${o._id}`} className="btn btn-primary btn-sm" style={{ marginTop: 4 }}>
                Details
              </Link>
            </div>
          ))}
        </div>
      )}

      <Pagination pagination={pagination} onPageChange={setPage} />
    </div>
  );
};

export default OwnerOrders;
