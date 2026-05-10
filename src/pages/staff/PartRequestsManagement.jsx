import { useEffect, useMemo, useState } from "react";
import { getCustomers } from "../../services/customerService";
import {
  getAllPartRequests,
  updatePartRequestStatus,
} from "../../services/partRequestService";

const STATUS_COLORS = {
  Pending: "#f59e0b",
  Sourcing: "#3b82f6",
  Available: "#10b981",
  Rejected: "#ef4444",
  Cancelled: "#6b7280",
};

const STATUS_BADGE_BG = {
  Pending: "rgba(245, 158, 11, 0.1)",
  Sourcing: "rgba(59, 130, 246, 0.1)",
  Available: "rgba(16, 185, 129, 0.1)",
  Rejected: "rgba(239, 68, 68, 0.1)",
  Cancelled: "rgba(107, 114, 128, 0.1)",
};

export default function PartRequestsManagement() {
  const [requests, setRequests] = useState([]);
  const [allCustomers, setAllCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const [saving, setSaving] = useState(false);

  async function loadRequests() {
    setLoading(true);
    setLoadError("");
    try {
      const [requestData, customerData] = await Promise.all([
        getAllPartRequests(),
        getCustomers(),
      ]);
      setRequests(requestData);
      setAllCustomers(customerData);
    } catch (err) {
      setRequests([]);
      setAllCustomers([]);
      setLoadError(err.message || "Failed to load part requests.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadRequests();
  }, []);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [comments, setComments] = useState({});
  const [commentErrors, setCommentErrors] = useState({});

  // Get customer name by ID
  const getCustomerName = (customerId) => {
    const customer = allCustomers.find((c) => c.id === customerId);
    return customer ? customer.fullName : "Unknown";
  };

  // Filter and search logic
  const filteredRequests = useMemo(() => {
    return requests.filter((request) => {
      const customerName = getCustomerName(request.customerId);
      const matchesSearch =
        request.partName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        customerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        request.status.toLowerCase().includes(searchQuery.toLowerCase());

      const matchesFilter = !filterStatus || request.status === filterStatus;

      return matchesSearch && matchesFilter;
    });
  }, [requests, searchQuery, filterStatus]);

  async function handleStatusChange(requestId, newStatus) {
    const comment = comments[requestId]?.trim();

    if (!comment) {
      setCommentErrors((prev) => ({
        ...prev,
        [requestId]: "Comment is required before updating request status.",
      }));
      return;
    }

    setCommentErrors((prev) => ({ ...prev, [requestId]: "" }));
    setActionError("");
    setSaving(true);

    try {
      const updated = await updatePartRequestStatus(requestId, newStatus, comment);
      setRequests((prev) => prev.map((r) => (r.id === requestId ? updated : r)));
      setSelectedRequest(updated);
      setComments((prev) => ({ ...prev, [requestId]: "" }));
    } catch (err) {
      setActionError(err.message || "Failed to update part request.");
    } finally {
      setSaving(false);
    }
  }

  const handleCommentChange = (requestId, value) => {
    setComments((prev) => ({
      ...prev,
      [requestId]: value,
    }));

    if (commentErrors[requestId]) {
      setCommentErrors((prev) => ({ ...prev, [requestId]: "" }));
    }
  };

  return (
    <>
      <section className="page-header">
        <p className="eyebrow-text">Staff · Parts</p>
        <h1>Manage Part Requests</h1>
        <p className="muted-text">
          Review and fulfill requests for unavailable parts from our customers.
        </p>
        <div className="page-meta-chips">
          <span>{requests.length} total requests</span>
          <span>{requests.filter((request) => request.status === "Pending").length} pending</span>
          <span>{filteredRequests.length} currently shown</span>
        </div>
      </section>

      {loadError && (
        <section className="sync-banner sync-banner-warn">
          <p>{loadError}</p>
        </section>
      )}

      {actionError && <p className="auth-error">{actionError}</p>}

      {/* Search */}
      <article className="surface-card section-card">
        <div className="section-head">
          <h2>Search & Filter</h2>
        </div>
        <div className="search-filter-wrapper">
          <input
            type="text"
            placeholder="Search by part name, customer name, or status..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="search-input"
          />
        </div>
        <div className="filter-buttons-wrapper">
          <button
            className={`filter-btn ${filterStatus === "" ? "active" : ""}`}
            onClick={() => setFilterStatus("")}
          >
            All
          </button>
          <button
            className={`filter-btn ${filterStatus === "Pending" ? "active" : ""}`}
            onClick={() => setFilterStatus("Pending")}
          >
            Pending
          </button>
          <button
            className={`filter-btn ${filterStatus === "Sourcing" ? "active" : ""}`}
            onClick={() => setFilterStatus("Sourcing")}
          >
            Sourcing
          </button>
          <button
            className={`filter-btn ${filterStatus === "Available" ? "active" : ""}`}
            onClick={() => setFilterStatus("Available")}
          >
            Available
          </button>
          <button
            className={`filter-btn ${filterStatus === "Rejected" ? "active" : ""}`}
            onClick={() => setFilterStatus("Rejected")}
          >
            Rejected
          </button>
        </div>
      </article>

      {/* Requests List */}
      <article className="surface-card section-card">
        <div className="section-head section-head-row">
          <h2>Requests</h2>
          <span className="report-section-badge">Track status and update comments</span>
        </div>

        {loading ? (
          <p className="muted-text panel-state-text">Loading part requests…</p>
        ) : filteredRequests.length === 0 ? (
          <section className="panel-state-empty">
            <h3>No request matches found</h3>
            <p className="muted-text">
              {searchQuery || filterStatus
                ? "Adjust your search or status filter to see more requests."
                : "No part requests at this time."}
            </p>
            {(searchQuery || filterStatus) && (
              <button
                className="app-button app-button-secondary"
                onClick={() => {
                  setSearchQuery("");
                  setFilterStatus("");
                }}
              >
                Clear Search & Filter
              </button>
            )}
          </section>
        ) : (
          <div className="requests-table">
            {filteredRequests.map((request) => (
              <div key={request.id} className="request-row">
                <div className="request-col request-part">
                  <span className="request-label">Part</span>
                  <span className="request-value">{request.partName}</span>
                </div>
                <div className="request-col request-customer">
                  <span className="request-label">Customer</span>
                  <span className="request-value">
                    {request.customerName || getCustomerName(request.customerId)}
                  </span>
                </div>
                <div className="request-col request-vehicle">
                  <span className="request-label">Vehicle</span>
                  <span className="request-value">{request.vehicleInfo}</span>
                </div>
                <div className="request-col request-status">
                  <span className="request-label">Status</span>
                  <span
                    className="status-badge"
                    style={{
                      backgroundColor: STATUS_BADGE_BG[request.status],
                      color: STATUS_COLORS[request.status],
                    }}
                  >
                    {request.status}
                  </span>
                </div>
                <div className="request-col request-action">
                  <button
                    className="view-btn"
                    onClick={() => setSelectedRequest(request)}
                  >
                    View
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </article>

      {/* Request Details Modal */}
      {selectedRequest && (
        <div className="modal-overlay" onClick={() => setSelectedRequest(null)}>
          <div
            className="modal-content part-request-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <h2>{selectedRequest.partName}</h2>
              <button
                className="close-btn"
                onClick={() => setSelectedRequest(null)}
              >
                Close
              </button>
            </div>
            <div className="modal-body">
              {/* Request Details */}
              <div className="detail-section">
                <h3>Request Details</h3>
                <div className="detail-grid">
                  <div className="detail-item">
                    <label>Part Name</label>
                    <p>{selectedRequest.partName}</p>
                  </div>
                  {selectedRequest.partNumber && (
                    <div className="detail-item">
                      <label>Part / OEM Number</label>
                      <p>{selectedRequest.partNumber}</p>
                    </div>
                  )}
                  <div className="detail-item">
                    <label>Quantity</label>
                    <p>{selectedRequest.quantity ?? 1}</p>
                  </div>
                  {selectedRequest.category && (
                    <div className="detail-item">
                      <label>Category</label>
                      <p>{selectedRequest.category}</p>
                    </div>
                  )}
                  {selectedRequest.urgency && (
                    <div className="detail-item">
                      <label>Urgency</label>
                      <p>{selectedRequest.urgency}</p>
                    </div>
                  )}
                  <div className="detail-item">
                    <label>Customer</label>
                    <p>
                      {selectedRequest.customerName ||
                        getCustomerName(selectedRequest.customerId)}
                    </p>
                  </div>
                  <div className="detail-item">
                    <label>Vehicle</label>
                    <p>{selectedRequest.vehicleInfo}</p>
                  </div>
                  <div className="detail-item">
                    <label>Status</label>
                    <p>
                      <span
                        className="status-badge"
                        style={{
                          backgroundColor: STATUS_BADGE_BG[selectedRequest.status],
                          color: STATUS_COLORS[selectedRequest.status],
                        }}
                      >
                        {selectedRequest.status}
                      </span>
                    </p>
                  </div>
                  <div className="detail-item">
                    <label>Requested Date</label>
                    <p>{selectedRequest.requestDate}</p>
                  </div>
                  {selectedRequest.customerNotes && (
                    <div className="detail-item full-width">
                      <label>Customer Notes</label>
                      <p className="notes-text">{selectedRequest.customerNotes}</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Staff Comment */}
              {selectedRequest.staffComment && (
                <div className="detail-section">
                  <h3>Staff Comment</h3>
                  <div className="staff-comment-box">
                    <p>{selectedRequest.staffComment}</p>
                  </div>
                </div>
              )}

              {/* Comment History */}
              {selectedRequest.commentHistory &&
                selectedRequest.commentHistory.length > 0 && (
                  <div className="detail-section">
                    <h3>Update History</h3>
                    <div className="history-list">
                      {selectedRequest.commentHistory.map((entry, idx) => (
                        <div key={idx} className="history-entry">
                          <div className="history-date">{entry.timestamp}</div>
                          <div className="history-status" style={{ color: STATUS_COLORS[entry.status] }}>
                            {entry.status}
                          </div>
                          <div className="history-comment">{entry.comment}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

              {/* New Comment */}
              <div className="detail-section">
                <h3>Add Update</h3>
                <div className="comment-input-box">
                  <textarea
                    placeholder="Add a comment (e.g., 'Will be available after 5 days', 'Currently sourcing from supplier')"
                    value={comments[selectedRequest.id] || ""}
                    onChange={(e) => handleCommentChange(selectedRequest.id, e.target.value)}
                    rows="3"
                    aria-invalid={Boolean(commentErrors[selectedRequest.id])}
                    aria-describedby={commentErrors[selectedRequest.id] ? `request-comment-error-${selectedRequest.id}` : undefined}
                  />
                </div>
                {commentErrors[selectedRequest.id] && (
                  <div className="error-message" id={`request-comment-error-${selectedRequest.id}`}>
                    {commentErrors[selectedRequest.id]}
                  </div>
                )}

                {/* Action Buttons */}
                <div className="action-buttons">
                  {selectedRequest.status !== "Pending" && (
                    <button
                      className="action-btn action-btn-pending"
                      disabled={saving}
                      onClick={() =>
                        handleStatusChange(selectedRequest.id, "Pending")
                      }
                    >
                      Mark as Pending
                    </button>
                  )}
                  {selectedRequest.status !== "Sourcing" && (
                    <button
                      className="action-btn action-btn-sourcing"
                      disabled={saving}
                      onClick={() =>
                        handleStatusChange(selectedRequest.id, "Sourcing")
                      }
                    >
                      Mark as Sourcing
                    </button>
                  )}
                  {(selectedRequest.status === "Sourcing" ||
                    selectedRequest.status === "Pending") && (
                    <button
                      className="action-btn action-btn-available"
                      disabled={saving}
                      onClick={() =>
                        handleStatusChange(selectedRequest.id, "Available")
                      }
                    >
                      Mark as Available
                    </button>
                  )}
                  {selectedRequest.status !== "Rejected" && (
                    <button
                      className="action-btn action-btn-rejected"
                      disabled={saving}
                      onClick={() =>
                        handleStatusChange(selectedRequest.id, "Rejected")
                      }
                    >
                      Reject Request
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

    </>
  );
}


