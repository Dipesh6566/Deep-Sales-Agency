import { useEffect, useState, useCallback } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import api from "../../api/axios";
import Pagination from "../../components/Pagination";

const WorkerHistory = () => {
  const [orders, setOrders] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  const fetchHistory = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get(`/orders?history=true&page=${page}&limit=10`);
      setOrders(data.orders);
      setPagination(data.pagination);
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to load history");
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Order History</h1>
          <p className="page-subtitle">All orders you have delivered</p>
        </div>
      </div>

      {loading ? (
        <div className="empty-state">Loading delivery history...</div>
      ) : orders.length === 0 ? (
        <div className="empty-state">You haven't completed any deliveries yet.</div>
      ) : (
        <div className="card-grid">
          {orders.map((o) => (
            <div className="card" key={o._id}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div className="card-title">{o.orderNumber}</div>
                <span className="badge badge-success">Delivered</span>
              </div>
              <div className="info-row">
                <span className="info-label">Shop</span>
                <span className="info-value">{o.shopName}</span>
              </div>
              <div className="info-row">
                <span className="info-label">Order Date</span>
                <span className="info-value">{new Date(o.createdAt).toLocaleDateString("en-IN")}</span>
              </div>
              <div className="info-row">
                <span className="info-label">Money Collected</span>
                <span className="info-value">₹{(o.amountCollected || 0).toLocaleString("en-IN")}</span>
              </div>
              <Link to={`/worker/orders/${o._id}`} className="btn btn-outline btn-sm" style={{ marginTop: 4 }}>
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

export default WorkerHistory;
