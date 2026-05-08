import { useEffect, useMemo, useState } from "react";
import { useAuth } from "../hooks/useAuth";
import { getProfileData } from "../services/profileService";

const permissionsByRole = {
  admin: [
    "Full access to admin and customer operations",
    "Manage staff, vendors, parts, and invoices",
    "View business reports and financial summaries",
    "Create customer records and sales invoices",
  ],
  staff: [
    "Manage customer records, invoices, and appointments",
    "Handle part requests, credits, and vendor records",
    "Moderate reviews and view financial and customer reports",
    "Browse inventory (read-only) and staff operations workspace",
  ],
  customer: [
    "Access personal dashboard and history",
    "View appointments and account details",
    "Manage vehicles and part requests",
  ],
};

function formatDate(value) {
  if (!value) return "—";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return "—";
  return parsed.toLocaleString("en-US", {
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatCurrency(value) {
  return `NPR ${Number(value || 0).toLocaleString("en-US")}`;
}

function ProfilePage() {
  const { currentUser, updateProfileDetails } = useAuth();
  const role = currentUser?.role || "staff";
  const permissions = permissionsByRole[role] || [];
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [loadError, setLoadError] = useState("");
  const [profileForm, setProfileForm] = useState(null);
  const [profileData, setProfileData] = useState({
    profile: null,
    salesHistory: [],
    historyLabel: "Recent Activity",
  });
  const [loadingProfile, setLoadingProfile] = useState(true);

  useEffect(() => {
    let mounted = true;

    async function loadProfile() {
      if (!currentUser) {
        return;
      }

      setLoadingProfile(true);
      setLoadError("");
      try {
        const data = await getProfileData(currentUser);
        if (mounted) {
          setProfileData(data);
        }
      } catch (err) {
        if (mounted) {
          setProfileData({
            profile: null,
            salesHistory: [],
            historyLabel: "Recent Activity",
          });
          setLoadError(err.message || "Failed to load profile.");
        }
      } finally {
        if (mounted) {
          setLoadingProfile(false);
        }
      }
    }

    loadProfile();

    return () => {
      mounted = false;
    };
  }, [currentUser]);

  const effectiveProfile = profileData.profile || currentUser || {};
  const profileView = profileForm || {
    fullName: effectiveProfile.fullName || "",
    title: effectiveProfile.title || "",
    phone: effectiveProfile.phone || "",
    email: effectiveProfile.email || "",
  };

  const recentHistory = useMemo(
    () => profileData.salesHistory.slice(0, 4),
    [profileData.salesHistory],
  );

  const profileTitle =
    role === "admin"
      ? "Administrator account profile"
      : role === "customer"
        ? "Customer account profile"
        : "Staff account profile";

  function startEditing() {
    setSaveError("");
    setProfileForm({
      fullName: effectiveProfile.fullName || "",
      title: effectiveProfile.title || "",
      phone: effectiveProfile.phone || "",
      department: effectiveProfile.department || "",
      email: effectiveProfile.email || "",
    });
    setIsEditing(true);
  }

  function handleChange(field, value) {
    setProfileForm((previous) => ({ ...previous, [field]: value }));
  }

  function handleCancel() {
    setSaveError("");
    setIsEditing(false);
    setProfileForm(null);
  }

  async function handleSave(event) {
    event.preventDefault();
    setSaveError("");

    if (!profileForm?.fullName?.trim()) {
      setSaveError("Full name is required.");
      return;
    }

    setIsSaving(true);
    const result = await updateProfileDetails(profileForm);
    setIsSaving(false);

    if (!result.ok) {
      setSaveError(result.message || "Could not update profile.");
      return;
    }

    setProfileData((previous) => ({
      ...previous,
      profile: {
        ...previous.profile,
        ...result.user,
        fullName: result.user.fullName,
        email: result.user.email,
        phone: result.user.phone,
      },
    }));
    setIsEditing(false);
    setProfileForm(null);
  }

  return (
    <>
      <section className="page-header profile-hero surface-card">
        <p className="eyebrow-text">Profile</p>
        <h1>{profileTitle}</h1>
        <p className="muted-text">
          View and update your account details. Changes are saved to the server.
        </p>
      </section>

      {loadError && (
        <section className="sync-banner sync-banner-warn">
          <p>{loadError}</p>
        </section>
      )}

      <section className="surface-card section-card profile-overview-card">
        <div className="profile-avatar profile-avatar-large" aria-hidden="true">
          {profileView.fullName?.charAt(0)?.toUpperCase() || "U"}
        </div>

        <div className="profile-overview-copy">
          <h2>{profileView.fullName || currentUser?.fullName || "User"}</h2>
          <p className="muted-text">{profileView.title || effectiveProfile.title}</p>
          <div className="profile-meta-row">
            <span className="profile-chip">{role}</span>
            <span className="profile-chip">{effectiveProfile.status || "Active"}</span>
            {role === "customer" && effectiveProfile.vehicleCount > 0 && (
              <span className="profile-chip">{effectiveProfile.vehicleCount} vehicle(s)</span>
            )}
          </div>
        </div>

        <div className="profile-actions-row">
          {!isEditing ? (
            <button type="button" className="app-button app-button-secondary" onClick={startEditing}>
              Edit Profile
            </button>
          ) : (
            <button type="button" className="app-button app-button-secondary" onClick={handleCancel}>
              Cancel
            </button>
          )}
        </div>
      </section>

      {isEditing && (
        <section className="surface-card section-card">
          <div className="section-head section-head-tight">
            <h2>Edit Profile Details</h2>
          </div>

          <form className="form-grid form-grid-four" onSubmit={handleSave}>
            <label className="field-wrap">
              Full Name
              <input
                className="field-input"
                value={profileForm.fullName}
                onChange={(event) => handleChange("fullName", event.target.value)}
                required
              />
            </label>

            <label className="field-wrap">
              Job Title
              <input
                className="field-input"
                value={profileForm.title}
                onChange={(event) => handleChange("title", event.target.value)}
                placeholder="Display title (session only)"
              />
            </label>

            <label className="field-wrap">
              Email
              <input
                className="field-input"
                type="email"
                value={profileForm.email}
                onChange={(event) => handleChange("email", event.target.value)}
                required
              />
            </label>

            <label className="field-wrap">
              Phone
              <input
                className="field-input"
                value={profileForm.phone}
                onChange={(event) => handleChange("phone", event.target.value)}
              />
            </label>

            <button type="submit" className="app-button" disabled={isSaving}>
              {isSaving ? "Saving…" : "Save Changes"}
            </button>
          </form>

          {saveError && <p className="auth-error profile-save-error">{saveError}</p>}
        </section>
      )}

      <section className="profile-grid profile-grid-staff">
        <article className="surface-card section-card">
          <div className="section-head section-head-tight">
            <h2>Account Information</h2>
          </div>
          <div className="detail-list">
            <div className="detail-row">
              <span className="detail-label">Name</span>
              <span>{effectiveProfile.fullName || currentUser?.fullName || "—"}</span>
            </div>
            <div className="detail-row">
              <span className="detail-label">Email</span>
              <span>{effectiveProfile.email || currentUser?.email || "—"}</span>
            </div>
            <div className="detail-row">
              <span className="detail-label">Phone</span>
              <span>{effectiveProfile.phone || "—"}</span>
            </div>
            {effectiveProfile.employeeId && (
              <div className="detail-row">
                <span className="detail-label">Employee ID</span>
                <span>{effectiveProfile.employeeId}</span>
              </div>
            )}
            <div className="detail-row">
              <span className="detail-label">Account Created</span>
              <span>{formatDate(effectiveProfile.createdAt)}</span>
            </div>
          </div>
        </article>

        <article className="surface-card section-card">
          <div className="section-head section-head-tight">
            <h2>Session Activity</h2>
          </div>
          <div className="detail-list">
            <div className="detail-row">
              <span className="detail-label">Last Updated</span>
              <span>{formatDate(effectiveProfile.lastLoginAt)}</span>
            </div>
            <div className="detail-row">
              <span className="detail-label">Status</span>
              <span>{effectiveProfile.status || "Active"}</span>
            </div>
            <div className="detail-row">
              <span className="detail-label">Role</span>
              <span>{role}</span>
            </div>
          </div>
        </article>
      </section>

      <section className="surface-card section-card">
        <div className="section-head section-head-tight section-head-row">
          <h2>{profileData.historyLabel}</h2>
          <span className="profile-section-badge">
            {role === "customer" ? "Your purchase invoices" : "Recent records from API"}
          </span>
        </div>
        {loadingProfile ? (
          <p className="muted-text profile-loading">Loading history…</p>
        ) : recentHistory.length === 0 ? (
          <p className="muted-text">
            {role === "customer"
              ? "No purchase history available yet."
              : "No sales history available yet."}
          </p>
        ) : (
          <div className="profile-history-list">
            {recentHistory.map((entry) => (
              <article key={entry.id} className="profile-history-item">
                <div>
                  <p className="profile-history-title">
                    {entry.customerName ||
                      (role === "customer" ? "Your purchase" : "Sale")}
                  </p>
                  <p className="muted-text profile-history-meta">
                    Invoice {entry.invoiceNumber} · {entry.date}
                  </p>
                </div>
                <div className="profile-history-right">
                  <strong>{formatCurrency(entry.total)}</strong>
                  <span
                    className={
                      entry.paymentStatus === "Credit"
                        ? "profile-history-badge profile-history-badge-warn"
                        : "profile-history-badge profile-history-badge-ok"
                    }
                  >
                    {entry.paymentStatus}
                  </span>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="surface-card section-card">
        <div className="section-head section-head-tight">
          <h2>Role Permissions</h2>
        </div>
        <ul className="profile-permissions">
          {permissions.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </section>
    </>
  );
}

export default ProfilePage;
