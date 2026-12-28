import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import toast from "react-hot-toast";
import api from "../../api/axios";

const OwnerCustomerDetails = () => {
  const { id } = useParams();
  const [customer, setCustomer] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const { data } = await api.get(`/owner/customers/${id}`);
        setCustomer(data.customer);
      } catch (error) {
        toast.error(error.response?.data?.message || "Failed to load customer");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  if (loading) return <div className="empty-state">Loading customer details...</div>;
  if (!customer) return <div className="empty-state">Customer not found.</div>;

  return (
    <div>
      <div className="page-header">
        <div>
          <Link to="/owner/customers" className="page-subtitle">← Back to Customers</Link>
          <h1 className="page-title" style={{ marginTop: 4 }}>{customer.shopName}</h1>
        </div>
      </div>

      <div className="detail-panel">
        <div className="detail-grid" style={{ marginTop: 0 }}>
          <div className="detail-item">
            <label>Customer Name</label>
            <div>{customer.name}</div>
          </div>
          <div className="detail-item">
            <label>Email</label>
            <div>{customer.email}</div>
          </div>
          <div className="detail-item">
            <label>Phone Number</label>
            <div>{customer.phone || "—"}</div>
          </div>
          <div className="detail-item">
            <label>Shop Name</label>
            <div>{customer.shopName}</div>
          </div>
          <div className="detail-item">
            <label>City Region</label>
            <div>{customer.region}</div>
          </div>
          <div className="detail-item" style={{ gridColumn: "1 / -1" }}>
            <label>Shop Address</label>
            <div>{customer.shopAddress}</div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default OwnerCustomerDetails;
