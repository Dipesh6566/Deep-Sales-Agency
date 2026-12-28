import { useEffect, useState, useCallback } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import api from "../../api/axios";
import Pagination from "../../components/Pagination";

const OwnerSuppliers = () => {
  const [suppliers, setSuppliers] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  const fetchSuppliers = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get(`/owner/suppliers?page=${page}&limit=12`);
      setSuppliers(data.suppliers);
      setPagination(data.pagination);
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to load suppliers");
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    fetchSuppliers();
  }, [fetchSuppliers]);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Suppliers</h1>
          <p className="page-subtitle">Factories supplying products to Deep Sales Agency</p>
        </div>
      </div>

      {loading ? (
        <div className="empty-state">Loading suppliers...</div>
      ) : suppliers.length === 0 ? (
        <div className="empty-state">No suppliers registered yet.</div>
      ) : (
        <div className="card-grid">
          {suppliers.map((s) => (
            <div className="card" key={s._id}>
              <div className="card-title">{s.companyName || "—"}</div>
              <div className="info-row">
                <span className="info-label">Company Owner</span>
                <span className="info-value">{s.name}</span>
              </div>
              <Link to={`/owner/suppliers/${s._id}`} className="btn btn-primary btn-sm" style={{ marginTop: 6 }}>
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

export default OwnerSuppliers;
