import { useEffect, useState, useCallback } from "react";
import { useParams, Link } from "react-router-dom";
import toast from "react-hot-toast";
import api from "../../api/axios";

const STATUS_FLOW = ["Pending", "Accepted", "In transit", "Delivered"];

const SupplierStockOrderDetails = () => {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const fetchOrder = useCallback(async () => {
    try {
      const { data } = await api.get(`/stock/restock-orders/${id}`);
      setOrder(data.order);
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to load restock order");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchOrder();
  }, [fetchOrder]);

  const updateStatus = async (newStatus) => {
    setBusy(true);
    try {
      const { data } = await api.patch(`/stock/restock-orders/${id}/status`, {
        status: newStatus,
      });
      toast.success(data.message);
      setOrder(data.order);
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to update status");
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <div className="empty-state">Loading order details...</div>;
  if (!order) return <div className="empty-state">Stock order not found.</div>;

  const currentIdx = STATUS_FLOW.indexOf(order.status);
  const nextStatus = currentIdx < STATUS_FLOW.length - 1 ? STATUS_FLOW[currentIdx + 1] : null;

  return (
    <div>
      <div className="page-header">
        <div>
          <Link to="/supplier/stock-orders" className="page-subtitle">← Back to Stock Orders</Link>
          <h1 className="page-title" style={{ marginTop: 4 }}>
            {order.orderNumber}{" "}
            <span className={`badge ${order.status === "Delivered" ? "badge-success" : "badge-warning"}`} style={{ marginLeft: 8 }}>
              {order.status}
            </span>
          </h1>
        </div>
        {nextStatus && !order.isConfirmed && (
          <button
            type="button"
            className="btn btn-primary"
            disabled={busy}
            onClick={() => updateStatus(nextStatus)}
          >
            Mark as {nextStatus}
          </button>
        )}
      </div>

      <div className="detail-panel" style={{ marginBottom: 22 }}>
        <div className="detail-grid" style={{ marginTop: 0 }}>
          <div className="detail-item">
            <label>Order Number</label>
            <div>{order.orderNumber}</div>
          </div>
          <div className="detail-item">
            <label>Order Date</label>
            <div>{new Date(order.createdAt).toLocaleDateString("en-IN")}</div>
          </div>
          <div className="detail-item">
            <label>Delivery Date</label>
            <div>{order.deliveryDate ? new Date(order.deliveryDate).toLocaleDateString("en-IN") : "Not delivered yet"}</div>
          </div>
          <div className="detail-item">
            <label>Total Boxes</label>
            <div>{order.totalBoxes}</div>
          </div>
          <div className="detail-item">
            <label>Total Amount Payable</label>
            <div>₹{order.totalAmount.toLocaleString("en-IN")}</div>
          </div>
          <div className="detail-item">
            <label>Order Status</label>
            <div>{order.status} {order.isConfirmed ? "(Confirmed by Owner)" : ""}</div>
          </div>
        </div>
      </div>

      <h2 style={{ fontSize: "1.15rem", marginBottom: 12 }}>Products Ordered</h2>
      <div className="card-grid">
        {order.items.map((item, idx) => (
          <div className="card" key={idx}>
            <div className="card-title">{item.productName}</div>
            <div className="info-row">
              <span className="info-label">Boxes Ordered</span>
              <span className="info-value">{item.orderedBoxes}</span>
            </div>
            <div className="info-row">
              <span className="info-label">CPB</span>
              <span className="info-value">₹{item.cpb}</span>
            </div>
            <div className="info-row">
              <span className="info-label">Subtotal</span>
              <span className="info-value">₹{(item.orderedBoxes * item.cpb).toLocaleString("en-IN")}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default SupplierStockOrderDetails;
