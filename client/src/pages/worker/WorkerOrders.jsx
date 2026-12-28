import { useEffect, useState, useCallback } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import api from "../../api/axios";
import Pagination from "../../components/Pagination";

const WorkerOrders = () => {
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
          <h1 className="page-title">Assigned Orders</h1>
          <p className="page-subtitle">Orders assigned to you for delivery</p>
        </div>
      </div>

      {loading ? (
        <div className="empty-state">Loading assigned orders...</div>
      ) : orders.length === 0 ? (
        <div className="empty-state">No active deliveries assigned to you right now.</div>
      ) : (
        <div className="card-grid">
          {orders.map((o) => (
            <div className="card" key={o._id}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div className="card-title">{o.orderNumber}</div>
                <span className={`badge ${o.status === "On the way" ? "badge-info" : "badge-warning"}`}>
                  {o.status}
                </span>
              </div>
              <div className="info-row">
                <span className="info-label">Shop</span>
                <span className="info-value">{o.shopName}</span>
              </div>
              <div className="info-row">
                <span className="info-label">Address</span>
                <span className="info-value">{o.shopAddress}</span>
              </div>
              <div className="info-row">
                <span className="info-label">Total Boxes</span>
                <span className="info-value">{o.totalBoxes}</span>
              </div>
              <Link to={`/worker/orders/${o._id}`} className="btn btn-primary btn-sm" style={{ marginTop: 4 }}>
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

export default WorkerOrders;
