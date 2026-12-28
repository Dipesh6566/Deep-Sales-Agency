import { useEffect, useState, useCallback } from "react";
import { useParams, Link } from "react-router-dom";
import toast from "react-hot-toast";
import api, { getImageSrc } from "../../api/axios";

const getStockBadge = (status) => {
  if (status === "Out of stock") return "badge-danger";
  if (status === "Low stock") return "badge-warning";
  return "badge-success";
};

const OwnerProductDetails = () => {
  const { id } = useParams();
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showRestock, setShowRestock] = useState(false);
  const [boxes, setBoxes] = useState(100);
  const [submitting, setSubmitting] = useState(false);

  const fetchProduct = useCallback(async () => {
    try {
      const { data } = await api.get(`/products/${id}`);
      setProduct(data.product);
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to load product");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchProduct();
  }, [fetchProduct]);

  const handleToggleActive = async () => {
    try {
      const { data } = await api.patch(`/products/${id}/toggle-active`);
      toast.success(data.message);
      setProduct((prev) => ({ ...prev, isActive: data.product.isActive }));
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to update product status");
    }
  };

  const handleRestock = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const { data } = await api.post("/stock/restock-orders", {
        productId: product._id,
        boxes: Number(boxes),
      });
      toast.success(data.message);
      setShowRestock(false);
      setBoxes(100);
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to create restock order");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <div className="empty-state">Loading product details...</div>;
  if (!product) return <div className="empty-state">Product not found.</div>;

  return (
    <div>
      <div className="page-header">
        <div>
          <Link to="/owner/products" className="page-subtitle">← Back to Products</Link>
          <h1 className="page-title" style={{ marginTop: 4 }}>{product.name}</h1>
        </div>
        <div className="btn-group">
          <button type="button" className="btn btn-primary" onClick={() => setShowRestock(true)}>
            Restock
          </button>
          <button
            type="button"
            className={`btn ${product.isActive ? "btn-danger" : "btn-success"}`}
            onClick={handleToggleActive}
          >
            {product.isActive ? "Deactivate" : "Activate"}
          </button>
        </div>
      </div>

      <div className="detail-panel">
        {product.photo && (
          <img
            src={getImageSrc(product.photo)}
            alt={product.name}
            style={{ width: "100%", maxHeight: 260, objectFit: "cover", borderRadius: 10, marginBottom: 16 }}
          />
        )}

        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 10 }}>
          <span className={`badge ${getStockBadge(product.stockStatus)}`}>
            {product.stockStatus} ({product.stock} boxes)
          </span>
          <span className={`badge ${product.isActive ? "badge-success" : "badge-danger"}`}>
            {product.isActive ? "Active" : "Inactive"}
          </span>
        </div>

        <div className="detail-grid">
          <div className="detail-item">
            <label>Product Name</label>
            <div>{product.name}</div>
          </div>
          <div className="detail-item">
            <label>Cost Per Box (CPB)</label>
            <div>₹{product.cpb}</div>
          </div>
          <div className="detail-item">
            <label>Cost Per Piece (CPP)</label>
            <div>₹{product.cpp}</div>
          </div>
          <div className="detail-item">
            <label>Pieces Per Box (PPB)</label>
            <div>{product.ppb}</div>
          </div>
          <div className="detail-item">
            <label>MRP (1 Piece)</label>
            <div>₹{product.mrp}</div>
          </div>
          <div className="detail-item">
            <label>Company Name</label>
            <div>{product.companyName}</div>
          </div>
          <div className="detail-item">
            <label>Company Owner Name</label>
            <div>{product.supplier?.name || "—"}</div>
          </div>
          <div className="detail-item">
            <label>Stock Status</label>
            <div>{product.stockStatus}</div>
          </div>
        </div>
      </div>

      {showRestock && (
        <div className="modal-backdrop" onClick={() => setShowRestock(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Restock Order</h3>
              <button type="button" className="btn btn-outline btn-sm" onClick={() => setShowRestock(false)}>
                Close
              </button>
            </div>
            <form onSubmit={handleRestock}>
              <div className="detail-grid" style={{ marginTop: 0, marginBottom: 14 }}>
                <div className="detail-item">
                  <label>Product</label>
                  <div>{product.name}</div>
                </div>
                <div className="detail-item">
                  <label>Company</label>
                  <div>{product.companyName}</div>
                </div>
                <div className="detail-item">
                  <label>Company Owner</label>
                  <div>{product.supplier?.name || "—"}</div>
                </div>
                <div className="detail-item">
                  <label>Owner Number</label>
                  <div>{product.supplier?.phone || "—"}</div>
                </div>
              </div>

              <div className="form-group">
                <label>Number of Boxes to Order</label>
                <input
                  type="number"
                  min={1}
                  className="form-control"
                  required
                  value={boxes}
                  onChange={(e) => setBoxes(e.target.value)}
                />
                <span className="page-subtitle">
                  Estimated Payable: ₹{(Number(boxes || 0) * product.cpb).toLocaleString("en-IN")}
                </span>
              </div>

              <div className="btn-group">
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? "Sending..." : "Send Restock Order"}
                </button>
                <button type="button" className="btn btn-outline" onClick={() => setShowRestock(false)}>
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

export default OwnerProductDetails;
