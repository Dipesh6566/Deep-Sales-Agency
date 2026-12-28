import { useEffect, useState, useCallback } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import api, { getImageSrc } from "../../api/axios";
import Pagination from "../../components/Pagination";

const SupplierProducts = () => {
  const [products, setProducts] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ name: "", ppb: "", cpb: "", mrp: "" });
  const [photoFile, setPhotoFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get(`/products?page=${page}&limit=12`);
      setProducts(data.products);
      setPagination(data.pagination);
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to load products");
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append("name", form.name);
      fd.append("ppb", form.ppb);
      fd.append("cpb", form.cpb);
      fd.append("mrp", form.mrp);
      if (photoFile) fd.append("photo", photoFile);

      const { data } = await api.post("/products", fd);
      toast.success(data.message);
      setShowCreate(false);
      setForm({ name: "", ppb: "", cpb: "", mrp: "" });
      setPhotoFile(null);
      fetchProducts();
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to create product");
    } finally {
      setSubmitting(false);
    }
  };

  const previewCpp =
    Number(form.ppb) > 0 && form.cpb !== ""
      ? (Number(form.cpb) / Number(form.ppb)).toFixed(2)
      : "—";

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">My Products</h1>
          <p className="page-subtitle">Products you supply to Deep Sales Agency</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => setShowCreate(true)}>
          + Create Product
        </button>
      </div>

      {loading ? (
        <div className="empty-state">Loading products...</div>
      ) : products.length === 0 ? (
        <div className="empty-state">No products yet. Click “+ Create Product” to add one.</div>
      ) : (
        <div className="card-grid">
          {products.map((p) => (
            <div className="card" key={p._id}>
              {p.photo ? (
                <img src={getImageSrc(p.photo)} alt={p.name} className="card-img" />
              ) : (
                <div className="card-img-placeholder">No Photo</div>
              )}
              <div className="card-title">{p.name}</div>
              <div className="info-row">
                <span className="info-label">Pieces / Box (PPB)</span>
                <span className="info-value">{p.ppb}</span>
              </div>
              <Link to={`/supplier/products/${p._id}`} className="btn btn-primary btn-sm" style={{ marginTop: 4 }}>
                Details
              </Link>
            </div>
          ))}
        </div>
      )}

      <Pagination pagination={pagination} onPageChange={setPage} />

      {showCreate && (
        <div className="modal-backdrop" onClick={() => setShowCreate(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Create Product</h3>
              <button type="button" className="btn btn-outline btn-sm" onClick={() => setShowCreate(false)}>
                Close
              </button>
            </div>
            <form onSubmit={handleCreate}>
              <div className="form-group">
                <label>Product Photo</label>
                <input
                  type="file"
                  accept="image/*"
                  className="form-control"
                  onChange={(e) => setPhotoFile(e.target.files[0])}
                />
              </div>
              <div className="form-group">
                <label>Product Name</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="e.g., Bisleri 1L Water Bottle"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Pieces Per Box (PPB)</label>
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
                  <label>Cost Per Box (CPB ₹)</label>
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
                <label>MRP of 1 Piece (₹)</label>
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  className="form-control"
                  required
                  value={form.mrp}
                  onChange={(e) => setForm({ ...form, mrp: e.target.value })}
                />
                <span className="page-subtitle">Auto-calculated CPP (Cost / Piece): ₹{previewCpp}</span>
              </div>
              <div className="btn-group">
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? "Creating..." : "Create Product"}
                </button>
                <button type="button" className="btn btn-outline" onClick={() => setShowCreate(false)}>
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

export default SupplierProducts;
