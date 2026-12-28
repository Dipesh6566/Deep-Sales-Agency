import { useEffect, useState, useCallback } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import api from "../../api/axios";
import Pagination from "../../components/Pagination";

const OwnerCustomers = () => {
  const [customers, setCustomers] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  const fetchCustomers = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get(`/owner/customers?page=${page}&limit=12`);
      setCustomers(data.customers);
      setPagination(data.pagination);
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to load customers");
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    fetchCustomers();
  }, [fetchCustomers]);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Customers</h1>
          <p className="page-subtitle">Registered shops ordering from Deep Sales Agency</p>
        </div>
      </div>

      {loading ? (
        <div className="empty-state">Loading customers...</div>
      ) : customers.length === 0 ? (
        <div className="empty-state">No customers registered yet.</div>
      ) : (
        <div className="card-grid">
          {customers.map((c) => (
            <div className="card" key={c._id}>
              <div className="card-title">{c.shopName || "—"}</div>
              <div className="info-row">
                <span className="info-label">Customer Name</span>
                <span className="info-value">{c.name}</span>
              </div>
              <Link to={`/owner/customers/${c._id}`} className="btn btn-primary btn-sm" style={{ marginTop: 6 }}>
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

export default OwnerCustomers;
