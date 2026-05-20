import { useCallback, useEffect, useMemo, useState } from "react";
import DataTable from "../../components/DataTable";
import KpiCard from "../../components/KpiCard";
import { getReviews, approveReview, rejectReview, deleteReview } from "../../services/reviewService";

function getStatusBadgeClass(status) {
  switch (status) {
    case "Approved":
      return "badge-approved";
    case "Rejected":
      return "badge-rejected";
    case "Inactive":
      return "badge-rejected";
    case "Pending":
    default:
      return "badge-pending";
  }
}

function truncateReviewText(text, maxLength = 50) {
  const value = text || "";
  if (value.length <= maxLength) {
    return value || "—";
  }
  return `${value.substring(0, maxLength)}...`;
}

function ReviewModeration() {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterStatus, setFilterStatus] = useState("All");
  const [actionInProgress, setActionInProgress] = useState(null);
  const [confirmAction, setConfirmAction] = useState(null);

  const loadReviews = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getReviews();
      setReviews(data);
    } catch (err) {
      console.error("Failed to load reviews:", err);
      setError(
        err?.message || "Unable to load reviews. Please try again later.",
      );
      setReviews([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadReviews();
  }, [loadReviews]);

  const filteredReviews = useMemo(() => {
    return reviews.filter((review) => {
      const matchesQuery =
        (review.customerName || "")
          .toLowerCase()
          .includes(searchQuery.toLowerCase()) ||
        (review.reviewText || "")
          .toLowerCase()
          .includes(searchQuery.toLowerCase()) ||
        String(review.rating ?? "").includes(searchQuery);

      const matchesStatus =
        filterStatus === "All" || review.status === filterStatus;

      return matchesQuery && matchesStatus;
    });
  }, [reviews, searchQuery, filterStatus]);

  const activeReviews = useMemo(
    () => reviews.filter((r) => r.status !== "Inactive"),
    [reviews],
  );

  const stats = useMemo(() => {
    return {
      total: activeReviews.length,
      pending: activeReviews.filter((r) => r.status === "Pending").length,
      approved: activeReviews.filter((r) => r.status === "Approved").length,
      rejected: activeReviews.filter((r) => r.status === "Rejected").length,
      inactive: reviews.filter((r) => r.status === "Inactive").length,
    };
  }, [reviews, activeReviews]);

  async function handleApproveReview(id) {
    setActionInProgress(id);
    setError(null);
    try {
      const updatedReview = await approveReview(id);
      setReviews((prev) =>
        prev.map((r) => (r.id === id ? updatedReview : r))
      );
      setConfirmAction(null);
    } catch (err) {
      console.error("Failed to approve review:", err);
      setError(`Failed to approve review: ${err.message}`);
    } finally {
      setActionInProgress(null);
    }
  }

  async function handleRejectReview(id) {
    setActionInProgress(id);
    setError(null);
    try {
      const updatedReview = await rejectReview(id);
      setReviews((prev) =>
        prev.map((r) => (r.id === id ? updatedReview : r))
      );
      setConfirmAction(null);
    } catch (err) {
      console.error("Failed to reject review:", err);
      setError(`Failed to reject review: ${err.message}`);
    } finally {
      setActionInProgress(null);
    }
  }

  async function handleDeleteReview(id) {
    setActionInProgress(id);
    setError(null);
    try {
      const updatedReview = await deleteReview(id);
      setReviews((prev) =>
        prev.map((r) => (r.id === id ? updatedReview : r)),
      );
      setConfirmAction(null);
    } catch (err) {
      console.error("Failed to deactivate review:", err);
      setError(`Failed to remove review: ${err.message}`);
    } finally {
      setActionInProgress(null);
    }
  }

  function openConfirmDialog(action, id) {
    setConfirmAction({ action, id });
  }

  function closeConfirmDialog() {
    setConfirmAction(null);
  }

  const tableRows = filteredReviews.map((review) => [
    review.customerName || "—",
    truncateReviewText(review.reviewText),
    `${review.rating}/5`,
    review.date,
    <span key={`status-${review.id}`} className={`badge ${getStatusBadgeClass(review.status)}`}>
      {review.status}
    </span>,
    <div
      key={`actions-${review.id}`}
      style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}
    >
      {(review.status === "Pending" || review.status === "Rejected") && (
        <button
          className="app-button app-button-small app-button-success"
          onClick={() => openConfirmDialog("approve", review.id)}
          disabled={actionInProgress === review.id}
        >
          {actionInProgress === review.id ? "..." : "Approve"}
        </button>
      )}
      {review.status === "Pending" && (
        <button
          className="app-button app-button-small app-button-danger"
          onClick={() => openConfirmDialog("reject", review.id)}
          disabled={actionInProgress === review.id}
        >
          {actionInProgress === review.id ? "..." : "Reject"}
        </button>
      )}
      {(review.status === "Approved" || review.status === "Rejected") && (
        <button
          className="app-button app-button-small"
          style={{
            backgroundColor: "#111",
            color: "#fff",
            borderColor: "#111",
          }}
          onClick={() => openConfirmDialog("delete", review.id)}
          disabled={actionInProgress === review.id}
        >
          {actionInProgress === review.id ? "..." : "Remove"}
        </button>
      )}
    </div>,
  ]);

  if (error && reviews.length === 0) {
    return (
      <>
        <section className="page-header">
          <p className="eyebrow-text">Moderation</p>
          <h1>Review Moderation</h1>
          <p className="muted-text">Review and moderate customer feedback.</p>
        </section>
        <div className="alert alert-warning" style={{ marginBottom: "1rem" }}>
          <p>{error}</p>
        </div>
      </>
    );
  }

  if (loading) {
    return (
      <>
        <section className="page-header">
          <p className="eyebrow-text">Moderation</p>
          <h1>Review Moderation</h1>
          <p className="muted-text">Review and moderate customer feedback.</p>
        </section>
        <div className="loading-state" style={{ textAlign: "center", padding: "2rem" }}>
          <p className="muted-text">Loading reviews...</p>
        </div>
      </>
    );
  }

  return (
    <>
      <section className="page-header">
        <p className="eyebrow-text">Moderation</p>
        <h1>Review Moderation</h1>
        <p className="muted-text">Review and moderate customer feedback.</p>
      </section>

      {error && (
        <div className="alert alert-warning" style={{ marginBottom: "1rem" }}>
          <p>{error}</p>
        </div>
      )}

      <section className="kpi-grid">
        <KpiCard
          title="Active Reviews"
          value={`${stats.total}`}
          hint={
            stats.inactive > 0
              ? `${stats.inactive} removed from queue`
              : "Excluding removed"
          }
        />
        <KpiCard
          title="Pending"
          value={`${stats.pending}`}
          hint="Awaiting moderation"
        />
        <KpiCard
          title="Approved"
          value={`${stats.approved}`}
          hint="Published reviews"
        />
        <KpiCard
          title="Rejected"
          value={`${stats.rejected}`}
          hint="Rejected reviews"
        />
      </section>

      <article className="surface-card section-card">
        <div className="section-head">
          <h2>Filter & Search</h2>
        </div>

        <div className="form-grid form-grid-two" style={{ paddingBottom: "1rem" }}>
          <label className="field-wrap">
            Search (Name, Text, Rating)
            <input
              className="field-input"
              type="text"
              placeholder="Search reviews..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </label>
          <label className="field-wrap">
            Filter by Status
            <select
              className="field-input"
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
            >
              <option>All</option>
              <option>Pending</option>
              <option>Approved</option>
              <option>Rejected</option>
              <option>Inactive</option>
            </select>
          </label>
        </div>
      </article>

      {filteredReviews.length > 0 ? (
        <DataTable
          title="Customer Reviews"
          columns={["Customer", "Review", "Rating", "Date", "Status", "Actions"]}
          rows={tableRows}
        />
      ) : (
        <article className="surface-card section-card">
          <div className="section-head">
            <h2>Customer Reviews</h2>
          </div>
          <div style={{ textAlign: "center", padding: "2rem", color: "var(--text-secondary)" }}>
            <p>
              {reviews.length === 0
                ? "No customer reviews in the system yet."
                : "No reviews found matching your filters."}
            </p>
          </div>
        </article>
      )}

      {/* Confirmation Modal */}
      {confirmAction && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: "400px" }}>
            <div className="modal-header">
              <h2>
                {confirmAction.action === "approve"
                  ? "Approve Review?"
                  : confirmAction.action === "reject"
                    ? "Reject Review?"
                    : "Remove Review?"}
              </h2>
              <button className="modal-close-button" onClick={closeConfirmDialog}>
                ✕
              </button>
            </div>

            <div className="modal-body">
              <p className="modal-description">
                {confirmAction.action === "approve"
                  ? "This review will be published and visible to other customers."
                  : confirmAction.action === "reject"
                    ? "This review will be hidden and not published."
                    : "This review will be marked inactive and hidden from the public queue."}
              </p>
            </div>

            <div className="modal-actions">
              <button
                type="button"
                className="app-button app-button-secondary"
                onClick={closeConfirmDialog}
                disabled={actionInProgress !== null}
              >
                Cancel
              </button>
              <button
                type="button"
                className={
                  confirmAction.action === "approve"
                    ? "app-button app-button-success"
                    : confirmAction.action === "reject"
                      ? "app-button app-button-danger"
                      : "app-button app-button-danger"
                }
                onClick={() => {
                  if (confirmAction.action === "approve") {
                    handleApproveReview(confirmAction.id);
                  } else if (confirmAction.action === "reject") {
                    handleRejectReview(confirmAction.id);
                  } else {
                    handleDeleteReview(confirmAction.id);
                  }
                }}
                disabled={actionInProgress !== null}
              >
                {actionInProgress !== null
                  ? "Processing..."
                  : confirmAction.action === "approve"
                    ? "Approve"
                    : confirmAction.action === "reject"
                      ? "Reject"
                      : "Remove"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default ReviewModeration;
