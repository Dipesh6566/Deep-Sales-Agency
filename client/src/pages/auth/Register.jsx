import { useState } from "react";
import { Link, useNavigate, Navigate } from "react-router-dom";
import toast from "react-hot-toast";
import { useAuth } from "../../context/AuthContext";
import { getHomeRoute } from "../../components/ProtectedRoute";

const REGIONS = ["North", "South", "East", "West"];

const Register = () => {
  const { user, register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    role: "customer",
    name: "",
    email: "",
    phone: "",
    password: "",
    confirmPassword: "",
    // Customer fields
    shopName: "",
    shopAddress: "",
    region: "North",
    // Supplier fields
    companyName: "",
    companyDistrict: "",
  });
  const [submitting, setSubmitting] = useState(false);

  if (user) {
    return <Navigate to={getHomeRoute(user)} replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.password !== form.confirmPassword) {
      toast.error("Passwords do not match");
      return;
    }

    setSubmitting(true);
    try {
      const data = await register(form);
      toast.success(data.message);
      navigate(getHomeRoute(data.user));
    } catch (error) {
      toast.error(error.response?.data?.message || "Registration failed");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card" style={{ maxWidth: 540 }}>
        <h1>Create Account</h1>
        <p className="subtitle">Register as a Customer or Supplier</p>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>I am a:</label>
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

          <div className="form-row">
            <div className="form-group">
              <label>Full Name</label>
              <input
                type="text"
                className="form-control"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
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
          </div>

          <div className="form-group">
            <label>Email</label>
            <input
              type="email"
              className="form-control"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Password</label>
              <input
                type="password"
                className="form-control"
                minLength={6}
                required
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
              />
            </div>

            <div className="form-group">
              <label>Re-enter Password</label>
              <input
                type="password"
                className="form-control"
                minLength={6}
                required
                value={form.confirmPassword}
                onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
              />
            </div>
          </div>

          {/* Role-specific fields collected right on the registration page */}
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

          <button
            type="submit"
            className="btn btn-primary"
            style={{ width: "100%" }}
            disabled={submitting}
          >
            {submitting ? "Creating account..." : "Register"}
          </button>
        </form>

        <p style={{ textAlign: "center", marginTop: 18, fontSize: "0.88rem" }}>
          Already have an account?{" "}
          <Link to="/login" style={{ color: "var(--primary)", fontWeight: 600 }}>
            Log in
          </Link>
        </p>
      </div>
    </div>
  );
};

export default Register;
