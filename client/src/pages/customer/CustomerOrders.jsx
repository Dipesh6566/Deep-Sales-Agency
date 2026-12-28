import { useEffect, useState, useCallback } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import api from "../../api/axios";
import Pagination from "../../components/Pagination";
import { getOrderStatusBadge } from "../owner/OwnerOrders";

const CustomerOrders = () => {
  const [orders, setOrders] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  const fetchOrders = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get(`/orders?page=${page}&limit=10`);
      setOrders(data.orders);
      setPagination(data.pagination);
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to load orders");
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Orders & History</h1>
          <p className="page-subtitle">Track your current and past orders</p>
        </div>
      </div>

      {loading ? (
        <div className="empty-state">Loading orders...</div>
      ) : orders.length === 0 ? (
        <div className="empty-state">
          <p style={{ marginBottom: 12 }}>You haven't placed any orders yet.</p>
          <Link to="/customer/products" className="btn btn-primary btn-sm">
            Shop Products
          </Link>
        </div>
      ) : (
        <div className="card-grid">
          {orders.map((o) => (
            <div className="card" key={o._id}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div className="card-title">{o.orderNumber}</div>
                <span className={`badge ${getOrderStatusBadge(o.status)}`}>{o.status}</span>
              </div>
              <div className="info-row">
                <span className="info-label">Order Date</span>
                <span className="info-value">{new Date(o.createdAt).toLocaleDateString("en-IN")}</span>
              </div>
              <div className="info-row">
                <span className="info-label">Delivery Date</span>
                <span className="info-value">
                  {o.deliveredAt ? new Date(o.deliveredAt).toLocaleDateString("en-IN") : "Pending"}
                </span>
              </div>
              <div className="info-row">
                <span className="info-label">Total Payable</span>
                <span className="info-value">₹{o.totalAmount.toLocaleString("en-IN")}</span>
              </div>
              <Link to={`/customer/orders/${o._id}`} className="btn btn-primary btn-sm" style={{ marginTop: 4 }}>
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

export default CustomerOrders;
