import { useEffect, useState, useCallback } from "react";
import toast from "react-hot-toast";
import api from "../../api/axios";
import Pagination from "../../components/Pagination";

const OwnerStock = () => {
  const [tab, setTab] = useState("receiving"); // "receiving" | "ledger"

  // Receiving stock state
  const [restockOrders, setRestockOrders] = useState([]);
  const [rPage, setRPage] = useState(1);
  const [rPagination, setRPagination] = useState(null);
  const [confirmOrder, setConfirmOrder] = useState(null);
  const [receivedMap, setReceivedMap] = useState({});

  // Stock ledger state
  const [ledger, setLedger] = useState([]);
  const [lPage, setLPage] = useState(1);
  const [lPagination, setLPagination] = useState(null);
  const [products, setProducts] = useState([]);

  // Manual adjust modal
  const [showAdjust, setShowAdjust] = useState(false);
  const [adjustForm, setAdjustForm] = useState({ productId: "", change: "", reason: "" });
  const [submitting, setSubmitting] = useState(false);

  const fetchRestockOrders = useCallback(async () => {
    try {
      const { data } = await api.get(`/stock/restock-orders?page=${rPage}&limit=10`);
      setRestockOrders(data.orders);
      setRPagination(data.pagination);
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to load restock orders");
    }
  }, [rPage]);

  const fetchLedger = useCallback(async () => {
    try {
      const { data } = await api.get(`/stock/ledger?page=${lPage}&limit=20`);
      setLedger(data.entries);
      setLPagination(data.pagination);
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to load stock history");
    }
  }, [lPage]);

  useEffect(() => {
    if (tab === "receiving") fetchRestockOrders();
    else fetchLedger();
  }, [tab, fetchRestockOrders, fetchLedger]);

  const openConfirmModal = (order) => {
    const initial = {};
    order.items.forEach((item) => {
      initial[item.product] = item.orderedBoxes;
    });
    setReceivedMap(initial);
    setConfirmOrder(order);
  };

  const handleConfirmReceived = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const receivedItems = confirmOrder.items.map((item) => ({
        productId: item.product,
        receivedBoxes: Number(receivedMap[item.product] ?? 0),
      }));
      const { data } = await api.post(
        `/stock/restock-orders/${confirmOrder._id}/confirm-received`,
        { receivedItems }
      );
      toast.success(data.message);
      setConfirmOrder(null);
      fetchRestockOrders();
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to confirm stock");
    } finally {
      setSubmitting(false);
    }
  };

  const openAdjustModal = async () => {
    try {
      const { data } = await api.get("/products?limit=100");
      setProducts(data.products);
      setAdjustForm({
        productId: data.products[0]?._id || "",
        change: "",
        reason: "",
      });
      setShowAdjust(true);
    } catch {
      toast.error("Failed to load products");
    }
  };

  const handleAdjustSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const { data } = await api.post("/stock/adjust", {
        productId: adjustForm.productId,
        change: Number(adjustForm.change),
        reason: adjustForm.reason,
      });
      toast.success(data.message);
      setShowAdjust(false);
      fetchLedger();
    } catch (error) {
      toast.error(error.response?.data?.message || "Adjustment failed");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Stock Management</h1>
          <p className="page-subtitle">Receive supplier restocks and review immutable stock history</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={openAdjustModal}>
          Adjust Stock
        </button>
      </div>

      <div className="tabs">
        <button
          type="button"
          className={`btn btn-sm ${tab === "receiving" ? "btn-primary" : "btn-outline"}`}
          onClick={() => setTab("receiving")}
        >
          Receiving Stock
        </button>
        <button
          type="button"
          className={`btn btn-sm ${tab === "ledger" ? "btn-primary" : "btn-outline"}`}
          onClick={() => setTab("ledger")}
        >
          Stock History (Ledger)
        </button>
      </div>

      {tab === "receiving" ? (
        <>
          {restockOrders.length === 0 ? (
            <div className="empty-state">No restock orders yet. Go to Products → Details → Restock.</div>
          ) : (
            <div className="card-grid">
              {restockOrders.map((o) => (
                <div className="card" key={o._id}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <div className="card-title">{o.orderNumber}</div>
                    <span
                      className={`badge ${
                        o.isConfirmed
                          ? "badge-success"
                          : o.status === "Delivered"
                          ? "badge-info"
                          : "badge-warning"
                      }`}
                    >
                      {o.isConfirmed ? "Received" : o.status}
                    </span>
                  </div>
                  <div className="info-row">
                    <span className="info-label">Supplier</span>
                    <span className="info-value">{o.supplier?.companyName || "—"}</span>
                  </div>
                  <div className="info-row">
                    <span className="info-label">Total Boxes</span>
                    <span className="info-value">{o.totalBoxes}</span>
                  </div>
                  <div className="info-row">
                    <span className="info-label">Amount Payable</span>
                    <span className="info-value">₹{o.totalAmount.toLocaleString("en-IN")}</span>
                  </div>
                  <div className="info-row">
                    <span className="info-label">Order Date</span>
                    <span className="info-value">{new Date(o.createdAt).toLocaleDateString("en-IN")}</span>
                  </div>

                  {o.status === "Delivered" && !o.isConfirmed && (
                    <button
                      type="button"
                      className="btn btn-success btn-sm"
                      onClick={() => openConfirmModal(o)}
                    >
                      Confirm Received
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
          <Pagination pagination={rPagination} onPageChange={setRPage} />
        </>
      ) : (
        <>
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Product</th>
                  <th>Change</th>
                  <th>Reason</th>
                  <th>Stock Left</th>
                  <th>Made By</th>
                </tr>
              </thead>
              <tbody>
                {ledger.length === 0 ? (
                  <tr>
                    <td colSpan={6} style={{ textAlign: "center", color: "var(--text-muted)" }}>
                      No stock history records yet.
                    </td>
                  </tr>
                ) : (
                  ledger.map((row) => (
                    <tr key={row._id}>
                      <td>{new Date(row.createdAt).toLocaleString("en-IN")}</td>
                      <td>{row.productName}</td>
                      <td>
                        <span className={`badge ${row.change > 0 ? "badge-success" : "badge-danger"}`}>
                          {row.change > 0 ? `+${row.change}` : row.change}
                        </span>
                      </td>
                      <td>{row.reason}</td>
                      <td><strong>{row.stockAfter}</strong></td>
                      <td>{row.madeByName}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          <Pagination pagination={lPagination} onPageChange={setLPage} />
        </>
      )}

      {/* Confirm Received Modal */}
      {confirmOrder && (
        <div className="modal-backdrop" onClick={() => setConfirmOrder(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Confirm Received — {confirmOrder.orderNumber}</h3>
              <button type="button" className="btn btn-outline btn-sm" onClick={() => setConfirmOrder(null)}>
                Close
              </button>
            </div>
            <form onSubmit={handleConfirmReceived}>
              <p className="page-subtitle" style={{ marginBottom: 14 }}>
                Enter the actual boxes received for each product. This can only be confirmed once.
              </p>
              {confirmOrder.items.map((item) => (
                <div className="form-group" key={item.product}>
                  <label>
                    {item.productName} (Ordered: {item.orderedBoxes} boxes)
                  </label>
                  <input
                    type="number"
                    min={0}
                    className="form-control"
                    required
                    value={receivedMap[item.product] ?? ""}
                    onChange={(e) =>
                      setReceivedMap({ ...receivedMap, [item.product]: e.target.value })
                    }
                  />
                </div>
              ))}
              <div className="btn-group">
                <button type="submit" className="btn btn-success" disabled={submitting}>
                  {submitting ? "Confirming..." : "Confirm & Add to Stock"}
                </button>
                <button type="button" className="btn btn-outline" onClick={() => setConfirmOrder(null)}>
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Manual Stock Adjustment Modal */}
      {showAdjust && (
        <div className="modal-backdrop" onClick={() => setShowAdjust(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Adjust Stock</h3>
              <button type="button" className="btn btn-outline btn-sm" onClick={() => setShowAdjust(false)}>
                Close
              </button>
            </div>
            <form onSubmit={handleAdjustSubmit}>
              <div className="form-group">
                <label>Product</label>
                <select
                  className="form-control"
                  required
                  value={adjustForm.productId}
                  onChange={(e) => setAdjustForm({ ...adjustForm, productId: e.target.value })}
                >
                  {products.map((p) => (
                    <option key={p._id} value={p._id}>
                      {p.name} (Current: {p.stock})
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label>Change (use negative for damaged, e.g. -2)</label>
                <input
                  type="number"
                  className="form-control"
                  required
                  placeholder="-2 or +5"
                  value={adjustForm.change}
                  onChange={(e) => setAdjustForm({ ...adjustForm, change: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label>Reason</label>
                <input
                  type="text"
                  className="form-control"
                  required
                  placeholder="e.g., 2 damaged boxes during unloading"
                  value={adjustForm.reason}
                  onChange={(e) => setAdjustForm({ ...adjustForm, reason: e.target.value })}
                />
              </div>
              <div className="btn-group">
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? "Saving..." : "Record Adjustment"}
                </button>
                <button type="button" className="btn btn-outline" onClick={() => setShowAdjust(false)}>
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

export default OwnerStock;
