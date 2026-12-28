import { useEffect, useState, useCallback } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import api, { getImageSrc } from "../../api/axios";
import Pagination from "../../components/Pagination";

const getStockBadge = (status) => {
  if (status === "Out of stock") return "badge-danger";
  if (status === "Low stock") return "badge-warning";
  return "badge-success";
};

const OwnerProducts = () => {
  const [products, setProducts] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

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

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Products</h1>
          <p className="page-subtitle">All products supplied to Deep Sales Agency</p>
        </div>
      </div>

      {loading ? (
        <div className="empty-state">Loading products...</div>
      ) : products.length === 0 ? (
        <div className="empty-state">No products added by suppliers yet.</div>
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
                <span className="info-label">Company</span>
                <span className="info-value">{p.companyName}</span>
              </div>
              <div className="info-row">
                <span className="info-label">Cost / Box (CPB)</span>
                <span className="info-value">₹{p.cpb}</span>
              </div>
              <div className="info-row">
                <span className="info-label">Pieces / Box (PPB)</span>
                <span className="info-value">{p.ppb}</span>
              </div>

              <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                <span className={`badge ${getStockBadge(p.stockStatus)}`}>
                  {p.stockStatus}
                </span>
                {!p.isActive && <span className="badge badge-danger">Inactive</span>}
              </div>

              <Link to={`/owner/products/${p._id}`} className="btn btn-primary btn-sm" style={{ marginTop: 4 }}>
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

export default OwnerProducts;
