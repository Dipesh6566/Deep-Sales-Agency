import { useEffect, useState, useCallback } from "react";
import toast from "react-hot-toast";
import api, { getImageSrc } from "../../api/axios";

const REGIONS = ["North", "South", "East", "West"];

const emptyForm = {
  name: "",
  email: "",
  phone: "",
  password: "",
  joinDate: new Date().toISOString().split("T")[0],
  bloodGroup: "",
  region: "North",
};

const OwnerWorkers = () => {
  const [workers, setWorkers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingWorker, setEditingWorker] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [photoFile, setPhotoFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const fetchWorkers = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get("/owner/workers");
      setWorkers(data.workers);
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to load workers");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchWorkers();
  }, [fetchWorkers]);

  const openCreate = () => {
    setEditingWorker(null);
    setForm(emptyForm);
    setPhotoFile(null);
    setShowModal(true);
  };

  const openEdit = (worker) => {
    setEditingWorker(worker);
    setForm({
      name: worker.name || "",
      email: worker.email || "",
      phone: worker.phone || "",
      password: "",
      joinDate: worker.joinDate ? worker.joinDate.split("T")[0] : "",
      bloodGroup: worker.bloodGroup || "",
      region: worker.region || "North",
    });
    setPhotoFile(null);
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append("name", form.name);
      fd.append("email", form.email);
      fd.append("phone", form.phone);
      fd.append("joinDate", form.joinDate);
      fd.append("bloodGroup", form.bloodGroup);
      fd.append("region", form.region);
      if (!editingWorker) fd.append("password", form.password);
      if (photoFile) fd.append("profilePhoto", photoFile);

      if (editingWorker) {
        const { data } = await api.put(`/owner/workers/${editingWorker._id}`, fd);
        toast.success(data.message);
      } else {
        const { data } = await api.post("/owner/workers", fd);
        toast.success(data.message);
      }
      setShowModal(false);
      fetchWorkers();
    } catch (error) {
      toast.error(error.response?.data?.message || "Action failed");
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleActive = async (worker) => {
    try {
      const { data } = await api.patch(`/owner/workers/${worker._id}/toggle-active`);
      toast.success(data.message);
      fetchWorkers();
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to update worker status");
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Workers</h1>
          <p className="page-subtitle">Create, edit, and manage godown & delivery workers</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={openCreate}>
          + Create Worker
        </button>
      </div>

      {loading ? (
        <div className="empty-state">Loading workers...</div>
      ) : workers.length === 0 ? (
        <div className="empty-state">No workers created yet. Click “+ Create Worker” to add one.</div>
      ) : (
        <div className="card-grid">
          {workers.map((w) => (
            <div className="card" key={w._id}>
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                {w.profilePhoto ? (
                  <img src={getImageSrc(w.profilePhoto)} alt={w.name} className="avatar" style={{ width: 52, height: 52 }} />
                ) : (
                  <div className="avatar" style={{ width: 52, height: 52 }}>
                    {(w.name || "W").slice(0, 2).toUpperCase()}
                  </div>
                )}
                <div>
                  <div className="card-title">{w.name}</div>
                  <span className={`badge ${w.isActive ? "badge-success" : "badge-danger"}`}>
                    {w.isActive ? "Active" : "Inactive"}
                  </span>
                </div>
              </div>

              <div className="info-row">
                <span className="info-label">Email</span>
                <span className="info-value">{w.email}</span>
              </div>
              <div className="info-row">
                <span className="info-label">Phone</span>
                <span className="info-value">{w.phone}</span>
              </div>
              <div className="info-row">
                <span className="info-label">Region</span>
                <span className="info-value">{w.region}</span>
              </div>
              <div className="info-row">
                <span className="info-label">Blood Group</span>
                <span className="info-value">{w.bloodGroup || "—"}</span>
              </div>
              <div className="info-row">
                <span className="info-label">Join Date</span>
                <span className="info-value">
                  {w.joinDate ? new Date(w.joinDate).toLocaleDateString("en-IN") : "—"}
                </span>
              </div>

              <div className="btn-group" style={{ marginTop: 6 }}>
                <button type="button" className="btn btn-outline btn-sm" onClick={() => openEdit(w)}>
                  Edit
                </button>
                <button
                  type="button"
                  className={`btn btn-sm ${w.isActive ? "btn-danger" : "btn-success"}`}
                  onClick={() => handleToggleActive(w)}
                >
                  {w.isActive ? "Deactivate" : "Activate"}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {showModal && (
        <div className="modal-backdrop" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>{editingWorker ? "Edit Worker" : "Create Worker"}</h3>
              <button type="button" className="btn btn-outline btn-sm" onClick={() => setShowModal(false)}>
                Close
              </button>
            </div>
            <form onSubmit={handleSubmit}>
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
              {!editingWorker && (
                <div className="form-group">
                  <label>Temporary Password</label>
                  <input
                    type="password"
                    className="form-control"
                    minLength={6}
                    required
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                  />
                </div>
              )}
              <div className="form-row">
                <div className="form-group">
                  <label>Delivery Region</label>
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
                <div className="form-group">
                  <label>Blood Group</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="e.g., O+"
                    value={form.bloodGroup}
                    onChange={(e) => setForm({ ...form, bloodGroup: e.target.value })}
                  />
                </div>
              </div>
              <div className="form-group">
                <label>Join Date</label>
                <input
                  type="date"
                  className="form-control"
                  value={form.joinDate}
                  onChange={(e) => setForm({ ...form, joinDate: e.target.value })}
                />
              </div>
              <div className="btn-group">
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? "Saving..." : editingWorker ? "Save Changes" : "Create Worker"}
                </button>
                <button type="button" className="btn btn-outline" onClick={() => setShowModal(false)}>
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

export default OwnerWorkers;
