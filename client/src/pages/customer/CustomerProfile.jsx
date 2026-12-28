import { useState } from "react";
import toast from "react-hot-toast";
import api, { getImageSrc } from "../../api/axios";
import { useAuth } from "../../context/AuthContext";
import ResetPasswordModal from "../../components/ResetPasswordModal";

const REGIONS = ["North", "South", "East", "West"];

const CustomerProfile = () => {
  const { user, updateUser } = useAuth();
  const [showReset, setShowReset] = useState(false);
  const [showEdit, setShowEdit] = useState(false);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    name: user?.name || "",
    email: user?.email || "",
    phone: user?.phone || "",
    shopName: user?.shopName || "",
    shopAddress: user?.shopAddress || "",
    region: user?.region || "North",
  });
  const [photoFile, setPhotoFile] = useState(null);

  const openEdit = () => {
    setForm({
      name: user?.name || "",
      email: user?.email || "",
      phone: user?.phone || "",
      shopName: user?.shopName || "",
      shopAddress: user?.shopAddress || "",
      region: user?.region || "North",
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
      fd.append("email", form.email);
      fd.append("phone", form.phone);
      fd.append("shopName", form.shopName);
      fd.append("shopAddress", form.shopAddress);
      fd.append("region", form.region);
      if (photoFile) fd.append("profilePhoto", photoFile);

      const { data } = await api.put("/customer/profile", fd);
      updateUser(data.user);
      toast.success(data.message);
      setShowEdit(false);
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to update profile");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Customer Profile</h1>
          <p className="page-subtitle">Manage your shop details and account</p>
        </div>
        <button type="button" className="btn btn-outline" onClick={() => setShowReset(true)}>
          Reset Password
        </button>
      </div>

      <div className="detail-panel">
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          {user?.profilePhoto ? (
            <img src={getImageSrc(user.profilePhoto)} alt={user.name} className="avatar avatar-lg" />
          ) : (
            <div className="avatar avatar-lg">{(user?.name || "C").slice(0, 2).toUpperCase()}</div>
          )}
          <div>
            <h2 style={{ fontSize: "1.3rem" }}>{user?.shopName}</h2>
            <span className="badge badge-info" style={{ marginTop: 4 }}>Customer</span>
          </div>
        </div>

        <div className="detail-grid">
          <div className="detail-item">
            <label>Customer Name</label>
            <div>{user?.name}</div>
          </div>
          <div className="detail-item">
            <label>Email</label>
            <div>{user?.email}</div>
          </div>
          <div className="detail-item">
            <label>Phone Number</label>
            <div>{user?.phone || "—"}</div>
          </div>
          <div className="detail-item">
            <label>Password</label>
            <div>••••••••</div>
          </div>
          <div className="detail-item">
            <label>Shop Name</label>
            <div>{user?.shopName || "—"}</div>
          </div>
          <div className="detail-item">
            <label>Shop Region</label>
            <div>{user?.region || "—"}</div>
          </div>
          <div className="detail-item" style={{ gridColumn: "1 / -1" }}>
            <label>Shop Address</label>
            <div>{user?.shopAddress || "—"}</div>
          </div>
        </div>

        <div style={{ marginTop: 20 }}>
          <button type="button" className="btn btn-primary" onClick={openEdit}>
            Edit Profile
          </button>
        </div>
      </div>

      {showEdit && (
        <div className="modal-backdrop" onClick={() => setShowEdit(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Edit Profile</h3>
              <button type="button" className="btn btn-outline btn-sm" onClick={() => setShowEdit(false)}>
                Close
              </button>
            </div>
            <form onSubmit={handleSave}>
              <div className="form-group">
                <label>Profile Photo</label>
                <input
                  type="file"
                  accept="image/*"
                  className="form-control"
                  onChange={(e) => setPhotoFile(e.target.files[0])}
                />
              </div>
              <div className="form-row">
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
                <div className="form-group">
                  <label>Phone (10 digits)</label>
                  <input
                    type="tel"
                    className="form-control"
                    pattern="\d{10}"
                    maxLength={10}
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
                      <option key={r} value={r}>{r}</option>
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

      {showReset && <ResetPasswordModal onClose={() => setShowReset(false)} />}
    </div>
  );
};

export default CustomerProfile;
