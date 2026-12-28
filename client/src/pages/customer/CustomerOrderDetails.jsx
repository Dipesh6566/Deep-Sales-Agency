import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import toast from "react-hot-toast";
import api from "../../api/axios";
import { getOrderStatusBadge } from "../owner/OwnerOrders";

const CustomerOrderDetails = () => {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const { data } = await api.get(`/orders/${id}`);
        setOrder(data.order);
      } catch (error) {
        toast.error(error.response?.data?.message || "Failed to load order");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  if (loading) return <div className="empty-state">Loading order details...</div>;
  if (!order) return <div className="empty-state">Order not found.</div>;

  return (
    <div>
      <div className="page-header">
        <div>
          <Link to="/customer/orders" className="page-subtitle">← Back to Orders & History</Link>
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
            <label>Order ID</label>
            <div>{order.orderNumber}</div>
          </div>
          <div className="detail-item">
            <label>Order Date</label>
            <div>{new Date(order.createdAt).toLocaleDateString("en-IN")}</div>
          </div>
          <div className="detail-item">
            <label>Delivery Date</label>
            <div>{order.deliveredAt ? new Date(order.deliveredAt).toLocaleDateString("en-IN") : "Not delivered yet"}</div>
          </div>
          <div className="detail-item">
            <label>Total Amount</label>
            <div>₹{order.totalAmount.toLocaleString("en-IN")}</div>
          </div>
          <div className="detail-item">
            <label>Total Boxes</label>
            <div>{order.totalBoxes}</div>
          </div>
          <div className="detail-item">
            <label>Shop Name</label>
            <div>{order.shopName}</div>
          </div>
          <div className="detail-item">
            <label>Delivery Worker</label>
            <div>{order.assignedWorker ? order.assignedWorker.name : "Not assigned yet"}</div>
          </div>
          <div className="detail-item">
            <label>Worker Number</label>
            <div>{order.assignedWorker?.phone || "—"}</div>
          </div>
          <div className="detail-item" style={{ gridColumn: "1 / -1" }}>
            <label>Shop Address</label>
            <div>{order.shopAddress}</div>
          </div>
        </div>
      </div>

      <h2 style={{ fontSize: "1.15rem", marginBottom: 12 }}>Products Ordered</h2>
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
              <span className="info-label">CPB</span>
              <span className="info-value">₹{item.cpb}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default CustomerOrderDetails;
