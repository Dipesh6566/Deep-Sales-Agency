import { useEffect, useState, useCallback } from "react";
import { useParams, Link } from "react-router-dom";
import toast from "react-hot-toast";
import api, { getImageSrc } from "../../api/axios";

const SupplierProductDetails = () => {
  const { id } = useParams();
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showEdit, setShowEdit] = useState(false);
  const [form, setForm] = useState({ name: "", ppb: "", cpb: "", mrp: "" });
  const [photoFile, setPhotoFile] = useState(null);
  const [saving, setSaving] = useState(false);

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

  const openEdit = () => {
    setForm({
      name: product.name,
      ppb: product.ppb,
      cpb: product.cpb,
      mrp: product.mrp,
    });
    setPhotoFile(null);
    setShowEdit(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const fd = new FormData();
      fd.append("name", form.name);
      fd.append("ppb", form.ppb);
      fd.append("cpb", form.cpb);
      fd.append("mrp", form.mrp);
      if (photoFile) fd.append("photo", photoFile);

      const { data } = await api.put(`/products/${id}`, fd);
      toast.success(data.message);
      setProduct(data.product);
      setShowEdit(false);
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to update product");
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="empty-state">Loading product...</div>;
  if (!product) return <div className="empty-state">Product not found.</div>;

  return (
    <div>
      <div className="page-header">
        <div>
          <Link to="/supplier/products" className="page-subtitle">← Back to Products</Link>
          <h1 className="page-title" style={{ marginTop: 4 }}>{product.name}</h1>
        </div>
        <button type="button" className="btn btn-primary" onClick={openEdit}>
          Edit Product
        </button>
      </div>

      <div className="detail-panel">
        {product.photo && (
          <img
            src={getImageSrc(product.photo)}
            alt={product.name}
            style={{ width: "100%", maxHeight: 260, objectFit: "cover", borderRadius: 10, marginBottom: 16 }}
          />
        )}
        <div className="detail-grid" style={{ marginTop: 0 }}>
          <div className="detail-item">
            <label>Name</label>
            <div>{product.name}</div>
          </div>
          <div className="detail-item">
            <label>Pieces Per Box (PPB)</label>
            <div>{product.ppb}</div>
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
            <label>MRP (1 Piece)</label>
            <div>₹{product.mrp}</div>
          </div>
        </div>
      </div>

      {showEdit && (
        <div className="modal-backdrop" onClick={() => setShowEdit(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Edit Product</h3>
              <button type="button" className="btn btn-outline btn-sm" onClick={() => setShowEdit(false)}>
                Close
              </button>
            </div>
            <form onSubmit={handleSave}>
              <div className="form-group">
                <label>Replace Photo (optional)</label>
                <input
                  type="file"
                  accept="image/*"
                  className="form-control"
                  onChange={(e) => setPhotoFile(e.target.files[0])}
                />
              </div>
              <div className="form-group">
                <label>Name</label>
                <input
                  type="text"
                  className="form-control"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>PPB</label>
                  <input
                    type="number"
                    min={1}
                    className="form-control"
                    required
                    value={form.ppb}
                    onChange={(e) => setForm({ ...form, ppb: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label>CPB (₹)</label>
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    className="form-control"
                    required
                    value={form.cpb}
                    onChange={(e) => setForm({ ...form, cpb: e.target.value })}
                  />
                </div>
              </div>
              <div className="form-group">
                <label>MRP (₹)</label>
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  className="form-control"
                  required
                  value={form.mrp}
                  onChange={(e) => setForm({ ...form, mrp: e.target.value })}
                />
              </div>
              <div className="btn-group">
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? "Saving..." : "Save Changes"}
                </button>
                <button type="button" className="btn btn-outline" onClick={() => setShowEdit(false)}>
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

export default SupplierProductDetails;
