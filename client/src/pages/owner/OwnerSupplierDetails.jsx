import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import toast from "react-hot-toast";
import api, { getImageSrc } from "../../api/axios";

const OwnerSupplierDetails = () => {
  const { id } = useParams();
  const [supplier, setSupplier] = useState(null);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const { data } = await api.get(`/owner/suppliers/${id}`);
        setSupplier(data.supplier);
        setProducts(data.products);
      } catch (error) {
        toast.error(error.response?.data?.message || "Failed to load supplier");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  if (loading) return <div className="empty-state">Loading supplier details...</div>;
  if (!supplier) return <div className="empty-state">Supplier not found.</div>;

  return (
    <div>
      <div className="page-header">
        <div>
          <Link to="/owner/suppliers" className="page-subtitle">← Back to Suppliers</Link>
          <h1 className="page-title" style={{ marginTop: 4 }}>{supplier.companyName}</h1>
        </div>
      </div>

      <div className="detail-panel" style={{ marginBottom: 24 }}>
        <div className="detail-grid" style={{ marginTop: 0 }}>
          <div className="detail-item">
            <label>Supplier Name</label>
            <div>{supplier.name}</div>
          </div>
          <div className="detail-item">
            <label>Company Name</label>
            <div>{supplier.companyName}</div>
          </div>
          <div className="detail-item">
            <label>Phone Number</label>
            <div>{supplier.phone || "—"}</div>
          </div>
          <div className="detail-item">
            <label>Email</label>
            <div>{supplier.email}</div>
          </div>
        </div>
      </div>

      <h2 style={{ fontSize: "1.15rem", marginBottom: 12 }}>Products Supplied ({products.length})</h2>
      {products.length === 0 ? (
        <div className="empty-state">This supplier hasn't added any products yet.</div>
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
                <span className="info-label">CPB</span>
                <span className="info-value">₹{p.cpb}</span>
              </div>
              <div className="info-row">
                <span className="info-label">PPB</span>
                <span className="info-value">{p.ppb}</span>
              </div>
              <Link to={`/owner/products/${p._id}`} className="btn btn-outline btn-sm">
                View Product
              </Link>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default OwnerSupplierDetails;
