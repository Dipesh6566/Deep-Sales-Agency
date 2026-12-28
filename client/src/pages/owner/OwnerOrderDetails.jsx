import { useEffect, useState, useCallback } from "react";
import { useParams, Link } from "react-router-dom";
import toast from "react-hot-toast";
import api from "../../api/axios";
import { getOrderStatusBadge } from "./OwnerOrders";

const OwnerOrderDetails = () => {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [workers, setWorkers] = useState([]);
  const [selectedWorker, setSelectedWorker] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const fetchOrder = useCallback(async () => {
    try {
      const { data } = await api.get(`/orders/${id}`);
      setOrder(data.order);
      setSelectedWorker(data.order.assignedWorker?._id || "");

      // Fetch active workers sorted with this order's region first!
      const wRes = await api.get(
        `/owner/workers?activeOnly=true&region=${encodeURIComponent(data.order.region)}`
      );
      setWorkers(wRes.data.workers);
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to load order");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchOrder();
  }, [fetchOrder]);

  const handleAccept = async () => {
    setBusy(true);
    try {
      const { data } = await api.patch(`/orders/${id}/accept`, {
        workerId: selectedWorker || undefined,
      });
      toast.success(data.message);
      setOrder(data.order);
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not accept order");
    } finally {
      setBusy(false);
    }
  };

  const handleReject = async () => {
    if (!window.confirm(`Reject order ${order.orderNumber}?`)) return;
    setBusy(true);
    try {
      const { data } = await api.patch(`/orders/${id}/reject`, {
        reason: "Rejected by Owner",
      });
      toast.success(data.message);
      setOrder((prev) => ({ ...prev, status: data.order.status }));
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not reject order");
    } finally {
      setBusy(false);
    }
  };

  const handleAssignWorker = async () => {
    if (!selectedWorker) {
      toast.error("Please select a worker first");
      return;
    }
    setBusy(true);
    try {
      const { data } = await api.patch(`/orders/${id}/assign-worker`, {
        workerId: selectedWorker,
      });
      toast.success(data.message);
      setOrder(data.order);
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not assign worker");
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <div className="empty-state">Loading order details...</div>;
  if (!order) return <div className="empty-state">Order not found.</div>;

  return (
    <div>
      <div className="page-header">
        <div>
          <Link to="/owner/orders" className="page-subtitle">← Back to Orders</Link>
          <h1 className="page-title" style={{ marginTop: 4 }}>
            {order.orderNumber}{" "}
            <span className={`badge ${getOrderStatusBadge(order.status)}`} style={{ marginLeft: 8 }}>
              {order.status}
            </span>
          </h1>
        </div>
      </div>

      <div className="detail-panel" style={{ marginBottom: 22 }}>
        <div className="detail-grid" style={{ marginTop: 0 }}>
          <div className="detail-item">
            <label>Shop Name</label>
            <div>{order.shopName}</div>
          </div>
          <div className="detail-item">
            <label>Shop Owner (Customer)</label>
            <div>{order.customer?.name || "—"}</div>
          </div>
          <div className="detail-item">
            <label>Customer Number</label>
            <div>{order.customer?.phone || "—"}</div>
          </div>
          <div className="detail-item">
            <label>Order Date</label>
            <div>{new Date(order.createdAt).toLocaleDateString("en-IN")}</div>
          </div>
          <div className="detail-item">
            <label>Region</label>
            <div>{order.region}</div>
          </div>
          <div className="detail-item">
            <label>Total Amount to Collect</label>
            <div>₹{order.totalAmount.toLocaleString("en-IN")}</div>
          </div>
          <div className="detail-item">
            <label>Assigned Worker</label>
            <div>{order.assignedWorker ? order.assignedWorker.name : "Unassigned"}</div>
          </div>
          <div className="detail-item">
            <label>Total Boxes</label>
            <div>{order.totalBoxes}</div>
          </div>
          <div className="detail-item" style={{ gridColumn: "1 / -1" }}>
            <label>Shop Address</label>
            <div>{order.shopAddress}</div>
          </div>
        </div>

        {/* Owner Action Area */}
        {(order.status === "Pending" || order.status === "Accepted") && (
          <div style={{ marginTop: 20, paddingTop: 16, borderTop: "1px solid var(--border)" }}>
            <div className="form-group" style={{ maxWidth: 380 }}>
              <label>Assign Delivery Worker (same region listed first)</label>
              <select
                className="form-control"
                value={selectedWorker}
                onChange={(e) => setSelectedWorker(e.target.value)}
              >
                <option value="">-- Select Active Worker --</option>
                {workers.map((w) => (
                  <option key={w._id} value={w._id}>
                    {w.name} ({w.region}){w.region === order.region ? " ★" : ""}
                  </option>
                ))}
              </select>
            </div>

            <div className="btn-group">
              {order.status === "Pending" && (
                <>
                  <button type="button" className="btn btn-success" disabled={busy} onClick={handleAccept}>
                    Accept Order
                  </button>
                  <button type="button" className="btn btn-danger" disabled={busy} onClick={handleReject}>
                    Reject Order
                  </button>
                </>
              )}
              {order.status === "Accepted" && (
                <button type="button" className="btn btn-primary" disabled={busy} onClick={handleAssignWorker}>
                  {order.assignedWorker ? "Reassign Worker" : "Assign Worker"}
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      <h2 style={{ fontSize: "1.15rem", marginBottom: 12 }}>Ordered Products</h2>
      <div className="card-grid">
        {order.items.map((item, idx) => (
          <div className="card" key={idx}>
            <div className="card-title">{item.productName}</div>
            <div className="info-row">
              <span className="info-label">Company</span>
              <span className="info-value">{item.companyName}</span>
            </div>
            <div className="info-row">
              <span className="info-label">Boxes Ordered</span>
              <span className="info-value">{item.boxes}</span>
            </div>
            <div className="info-row">
              <span className="info-label">Price / Box</span>
              <span className="info-value">₹{item.cpb}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default OwnerOrderDetails;
