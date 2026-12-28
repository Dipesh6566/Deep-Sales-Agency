import { useEffect, useState, useCallback } from "react";
import { useNavigate, Link } from "react-router-dom";
import toast from "react-hot-toast";
import api, { getImageSrc } from "../../api/axios";
import { useAuth } from "../../context/AuthContext";

const CustomerCart = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [cart, setCart] = useState({ items: [], totalBoxes: 0, totalAmount: 0 });
  const [loading, setLoading] = useState(true);
  const [placing, setPlacing] = useState(false);

  const fetchCart = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get("/customer/cart");
      setCart(data.cart);
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to load cart");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCart();
  }, [fetchCart]);

  const handleQtyChange = async (productId, stock, boxes) => {
    const qty = Math.max(0, Math.floor(Number(boxes) || 0));
    if (qty > stock) {
      toast.error(`Only ${stock} boxes available in stock`);
      return;
    }
    try {
      const { data } = await api.put("/customer/cart/item", { productId, boxes: qty });
      setCart(data.cart);
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not update quantity");
    }
  };

  const handleRemove = async (productId) => {
    try {
      const { data } = await api.delete(`/customer/cart/item/${productId}`);
      setCart(data.cart);
      toast.success(data.message);
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not remove item");
    }
  };

  const handlePlaceOrder = async () => {
    if (!window.confirm(`Place order for ${cart.totalBoxes} boxes (₹${cart.totalAmount})? Payment is collected on delivery.`)) {
      return;
    }
    setPlacing(true);
    try {
      const { data } = await api.post("/orders");
      toast.success(data.message);
      setCart({ items: [], totalBoxes: 0, totalAmount: 0 });
      navigate("/customer/orders");
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to place order");
    } finally {
      setPlacing(false);
    }
  };

  if (loading) return <div className="empty-state">Loading cart...</div>;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Your Cart</h1>
          <p className="page-subtitle">Payment is collected on delivery</p>
        </div>
      </div>

      {cart.items.length === 0 ? (
        <div className="empty-state">
          <p style={{ marginBottom: 12 }}>Your cart is empty.</p>
          <Link to="/customer/products" className="btn btn-primary btn-sm">
            Browse Products
          </Link>
        </div>
      ) : (
        <>
          <div className="detail-panel" style={{ marginBottom: 22 }}>
            <div className="detail-grid" style={{ marginTop: 0 }}>
              <div className="detail-item">
                <label>Total Boxes</label>
                <div>{cart.totalBoxes}</div>
              </div>
              <div className="detail-item">
                <label>Total Amount Payable</label>
                <div>₹{cart.totalAmount.toLocaleString("en-IN")}</div>
              </div>
              <div className="detail-item">
                <label>Shop Name</label>
                <div>{user?.shopName}</div>
              </div>
              <div className="detail-item">
                <label>Shop Address</label>
                <div>{user?.shopAddress}</div>
              </div>
            </div>
            <div style={{ marginTop: 18 }}>
              <button
                type="button"
                className="btn btn-success"
                disabled={placing}
                onClick={handlePlaceOrder}
              >
                {placing ? "Placing Order..." : "Place Order"}
              </button>
            </div>
          </div>

          <div className="card-grid">
            {cart.items.map((item) => {
              const p = item.product;
              return (
                <div className="card" key={p._id}>
                  {p.photo ? (
                    <img src={getImageSrc(p.photo)} alt={p.name} className="card-img" />
                  ) : (
                    <div className="card-img-placeholder">No Photo</div>
                  )}
                  <div className="card-title">{p.name}</div>
                  <div className="info-row">
                    <span className="info-label">Company</span>
                    <span className="info-value">{p.companyName}</span>
                  </div>
                  <div className="info-row">
                    <span className="info-label">CPB</span>
                    <span className="info-value">₹{p.cpb}</span>
                  </div>
                  <div className="info-row">
                    <span className="info-label">Subtotal</span>
                    <span className="info-value">₹{(p.cpb * item.boxes).toLocaleString("en-IN")}</span>
                  </div>
                  <div className="qty-control" style={{ justifyContent: "space-between", marginTop: 4 }}>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => handleQtyChange(p._id, p.stock, item.boxes - 1)}
                    >
                      −
                    </button>
                    <input
                      type="number"
                      min={1}
                      max={p.stock}
                      className="form-control"
                      value={item.boxes}
                      onChange={(e) => handleQtyChange(p._id, p.stock, e.target.value)}
                    />
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      disabled={item.boxes >= p.stock}
                      onClick={() => handleQtyChange(p._id, p.stock, item.boxes + 1)}
                    >
                      +
                    </button>
                  </div>
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    onClick={() => handleRemove(p._id)}
                  >
                    Remove
                  </button>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
};

export default CustomerCart;
