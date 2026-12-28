import { useEffect, useState, useCallback } from "react";
import { useParams, Link } from "react-router-dom";
import toast from "react-hot-toast";
import api from "../../api/axios";

const WorkerOrderDetails = () => {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showDeliver, setShowDeliver] = useState(false);
  const [amountCollected, setAmountCollected] = useState("");
  const [busy, setBusy] = useState(false);

  const fetchOrder = useCallback(async () => {
    try {
      const { data } = await api.get(`/orders/${id}`);
      setOrder(data.order);
      setAmountCollected(data.order.totalAmount);
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to load order");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchOrder();
  }, [fetchOrder]);

  const handleStartDelivery = async () => {
    setBusy(true);
    try {
      const { data } = await api.patch(`/orders/${id}/start-delivery`);
      toast.success(data.message);
      setOrder((prev) => ({ ...prev, status: data.order.status }));
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not start delivery");
    } finally {
      setBusy(false);
    }
  };

  const handleDeliver = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const { data } = await api.patch(`/orders/${id}/deliver`, {
        amountCollected: Number(amountCollected),
      });
      toast.success(data.message);
      setOrder((prev) => ({
        ...prev,
        status: data.order.status,
        amountCollected: data.order.amountCollected,
        deliveredAt: data.order.deliveredAt,
      }));
      setShowDeliver(false);
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not mark delivered");
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <div className="empty-state">Loading order details...</div>;
  if (!order) return <div className="empty-state">Order not found.</div>;

  const backLink = order.status === "Delivered" ? "/worker/history" : "/worker/orders";

  return (
    <div>
      <div className="page-header">
        <div>
          <Link to={backLink} className="page-subtitle">← Back</Link>
          <h1 className="page-title" style={{ marginTop: 4 }}>
            {order.orderNumber}{" "}
            <span
              className={`badge ${order.status === "Delivered" ? "badge-success" : "badge-info"}`}
              style={{ marginLeft: 8 }}
            >
              {order.status}
            </span>
          </h1>
        </div>

        <div className="btn-group">
          {order.status === "Accepted" && (
            <button type="button" className="btn btn-primary" disabled={busy} onClick={handleStartDelivery}>
              Accept Delivery
            </button>
          )}
          {order.status === "On the way" && (
            <button type="button" className="btn btn-success" disabled={busy} onClick={() => setShowDeliver(true)}>
              Mark Delivered
            </button>
          )}
        </div>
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
            <label>Total Amount to Collect</label>
            <div>₹{order.totalAmount.toLocaleString("en-IN")}</div>
          </div>
          <div className="detail-item">
            <label>Total Boxes</label>
            <div>{order.totalBoxes}</div>
          </div>
          <div className="detail-item">
            <label>Shop Owner Name</label>
            <div>{order.customer?.name || "—"}</div>
          </div>
          <div className="detail-item">
            <label>Shop Owner Number</label>
            <div>{order.customer?.phone || "—"}</div>
          </div>
          <div className="detail-item">
            <label>Shop Name</label>
            <div>{order.shopName}</div>
          </div>
          {order.status === "Delivered" && (
            <div className="detail-item">
              <label>Amount Collected</label>
              <div>₹{(order.amountCollected || 0).toLocaleString("en-IN")}</div>
            </div>
          )}
          <div className="detail-item" style={{ gridColumn: "1 / -1" }}>
            <label>Shop Address</label>
            <div>{order.shopAddress}</div>
          </div>
        </div>
      </div>

      <h2 style={{ fontSize: "1.15rem", marginBottom: 12 }}>Products in Order</h2>
      <div className="card-grid">
        {order.items.map((item, idx) => (
          <div className="card" key={idx}>
            <div className="card-title">{item.productName}</div>
            <div className="info-row">
              <span className="info-label">Company</span>
              <span className="info-value">{item.companyName}</span>
            </div>
            <div className="info-row">
              <span className="info-label">Boxes</span>
              <span className="info-value">{item.boxes}</span>
            </div>
          </div>
        ))}
      </div>

      {showDeliver && (
        <div className="modal-backdrop" onClick={() => setShowDeliver(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Mark Delivered — {order.orderNumber}</h3>
              <button type="button" className="btn btn-outline btn-sm" onClick={() => setShowDeliver(false)}>
                Close
              </button>
            </div>
            <form onSubmit={handleDeliver}>
              <div className="form-group">
                <label>Amount Collected (₹) — Expected: ₹{order.totalAmount}</label>
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  className="form-control"
                  required
                  value={amountCollected}
                  onChange={(e) => setAmountCollected(e.target.value)}
                />
              </div>
              <div className="btn-group">
                <button type="submit" className="btn btn-success" disabled={busy}>
                  {busy ? "Saving..." : "Confirm Delivered"}
                </button>
                <button type="button" className="btn btn-outline" onClick={() => setShowDeliver(false)}>
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default WorkerOrderDetails;
