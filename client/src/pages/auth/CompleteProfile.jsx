import { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { useAuth } from "../../context/AuthContext";
import { getHomeRoute } from "../../components/ProtectedRoute";

const REGIONS = ["North", "South", "East", "West"];

/**
 * Locked onboarding screen for brand-new Google Sign-In users.
 * They MUST choose Customer or Supplier and fill role details before
 * accessing any other page in the app.
 */
const CompleteProfile = () => {
  const { user, loading, completeProfile, logout } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    role: "customer",
    phone: "",
    shopName: "",
    shopAddress: "",
    region: "North",
    companyName: "",
    companyDistrict: "",
  });
  const [submitting, setSubmitting] = useState(false);

  if (loading) {
    return <div className="loading-screen">Loading...</div>;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (user.isProfileComplete && user.role !== "pending") {
    return <Navigate to={getHomeRoute(user)} replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const data = await completeProfile(form);
      toast.success(data.message);
      navigate(getHomeRoute(data.user));
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not complete profile");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card" style={{ maxWidth: 520 }}>
        <h1>Complete Your Profile</h1>
        <p className="subtitle">
          Signed in as <strong>{user.email}</strong>. Finish setup to unlock Deep Sales Agency.
        </p>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Choose your role</label>
            <div className="radio-group">
              <label className="radio-label">
                <input
                  type="radio"
                  name="role"
                  value="customer"
                  checked={form.role === "customer"}
                  onChange={() => setForm({ ...form, role: "customer" })}
                />
                Customer
              </label>
              <label className="radio-label">
                <input
                  type="radio"
                  name="role"
                  value="supplier"
                  checked={form.role === "supplier"}
                  onChange={() => setForm({ ...form, role: "supplier" })}
                />
                Supplier
              </label>
            </div>
          </div>

          <div className="form-group">
            <label>Phone Number (10 digits)</label>
            <input
              type="tel"
              className="form-control"
              pattern="\d{10}"
              maxLength={10}
              placeholder="9876543210"
              required
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
            />
          </div>

          {form.role === "customer" ? (
            <>
              <div className="form-row">
                <div className="form-group">
                  <label>Shop Name</label>
                  <input
                    type="text"
                    className="form-control"
                    required
                    value={form.shopName}
                    onChange={(e) => setForm({ ...form, shopName: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label>Shop Region</label>
                  <select
                    className="form-control"
                    value={form.region}
                    onChange={(e) => setForm({ ...form, region: e.target.value })}
                  >
                    {REGIONS.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label>Shop Address</label>
                <textarea
                  className="form-control"
                  rows={2}
                  required
                  value={form.shopAddress}
                  onChange={(e) => setForm({ ...form, shopAddress: e.target.value })}
                />
              </div>
            </>
          ) : (
            <div className="form-row">
              <div className="form-group">
                <label>Company Name</label>
                <input
                  type="text"
                  className="form-control"
                  required
                  value={form.companyName}
                  onChange={(e) => setForm({ ...form, companyName: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label>Company State / District</label>
                <input
                  type="text"
                  className="form-control"
                  required
                  value={form.companyDistrict}
                  onChange={(e) => setForm({ ...form, companyDistrict: e.target.value })}
                />
              </div>
            </div>
          )}

          <div className="btn-group">
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? "Saving..." : "Save & Continue"}
            </button>
            <button
              type="button"
              className="btn btn-outline"
              onClick={async () => {
                await logout();
                navigate("/login");
              }}
            >
              Use Different Account
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CompleteProfile;
