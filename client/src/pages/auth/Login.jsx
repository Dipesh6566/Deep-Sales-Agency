import { useState } from "react";
import { Link, useNavigate, Navigate } from "react-router-dom";
import { GoogleLogin } from "@react-oauth/google";
import toast from "react-hot-toast";
import { useAuth } from "../../context/AuthContext";
import { getHomeRoute } from "../../components/ProtectedRoute";

const Login = () => {
  const { user, login, googleLogin } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    email: "",
    password: "",
    asSupplier: false,
  });
  const [submitting, setSubmitting] = useState(false);

  // If already logged in, send straight to the user's home page
  if (user) {
    return <Navigate to={getHomeRoute(user)} replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const data = await login(form);
      toast.success(data.message);
      navigate(getHomeRoute(data.user));
    } catch (error) {
      toast.error(error.response?.data?.message || "Login failed");
    } finally {
      setSubmitting(false);
    }
  };

  /**
   * Called automatically when the user finishes picking a Google account in the popup.
   * `credentialResponse.credential` is the signed Google ID Token.
   * We send it straight to our backend POST /api/auth/google to verify!
   */
  const handleGoogleSuccess = async (credentialResponse) => {
    try {
      const data = await googleLogin(credentialResponse.credential);
      toast.success(data.message);
      navigate(getHomeRoute(data.user));
    } catch (error) {
      toast.error(error.response?.data?.message || "Google sign-in failed");
    }
  };

  const googleConfigured =
    import.meta.env.VITE_GOOGLE_CLIENT_ID &&
    !import.meta.env.VITE_GOOGLE_CLIENT_ID.includes("PASTE_YOUR");

  return (
    <div className="auth-page">
      <div className="auth-card">
        <h1>Deep Sales Agency</h1>
        <p className="subtitle">Sign in to your account</p>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Email</label>
            <input
              type="email"
              className="form-control"
              placeholder="you@example.com"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label>Password</label>
            <input
              type="password"
              className="form-control"
              placeholder="Enter password"
              required
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label className="checkbox-label">
              <input
                type="checkbox"
                checked={form.asSupplier}
                onChange={(e) => setForm({ ...form, asSupplier: e.target.checked })}
              />
              <span>Log in as Supplier</span>
            </label>
          </div>

          <button
            type="submit"
            className="btn btn-primary"
            style={{ width: "100%" }}
            disabled={submitting}
          >
            {submitting ? "Signing in..." : "Login"}
          </button>
        </form>

        <div className="divider">OR</div>

        {googleConfigured ? (
          <div style={{ display: "flex", justifyContent: "center" }}>
            <GoogleLogin
              onSuccess={handleGoogleSuccess}
              onError={() => toast.error("Google sign-in was cancelled or failed")}
              useOneTap={false}
            />
          </div>
        ) : (
          <p className="page-subtitle" style={{ textAlign: "center" }}>
            Google Sign-In will activate once <code>VITE_GOOGLE_CLIENT_ID</code> is set in{" "}
            <code>client/.env</code>.
          </p>
        )}

        <p style={{ textAlign: "center", marginTop: 18, fontSize: "0.88rem" }}>
          New Customer or Supplier?{" "}
          <Link to="/register" style={{ color: "var(--primary)", fontWeight: 600 }}>
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
};

export default Login;
