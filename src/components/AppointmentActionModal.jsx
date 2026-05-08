import { useState } from "react";

export default function AppointmentActionModal({ action, onSubmit, onClose, error }) {
  const [notes, setNotes] = useState("");
  const [newDate, setNewDate] = useState("");
  const [newTime, setNewTime] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const getActionTitle = () => {
    switch (action) {
      case "Confirm":
        return "Confirm Appointment";
      case "Complete":
        return "Mark Appointment Completed";
      case "Reject":
        return "Reject Appointment";
      case "Reschedule":
        return "Reschedule Appointment";
      default:
        return "Appointment Action";
    }
  };

  const getActionDescription = () => {
    switch (action) {
      case "Confirm":
        return "Confirm this appointment. The customer will be notified.";
      case "Complete":
        return "Mark this accepted appointment as completed. The customer will be notified.";
      case "Reject":
        return "Reject this appointment. The customer will be notified.";
      case "Reschedule":
        return "Reschedule this appointment to a new date and time. The customer will be notified.";
      default:
        return "";
    }
  };

  function handleSubmit(e) {
    e.preventDefault();
    setIsSubmitting(true);

    setTimeout(() => {
      onSubmit({
        action,
        notes,
        newDate: action === "Reschedule" ? newDate : undefined,
        newTime: action === "Reschedule" ? newTime : undefined,
      });
      setIsSubmitting(false);
    }, 300);
  }

  const getTodayDate = () => {
    const today = new Date();
    return today.toISOString().split("T")[0];
  };

  return (
    <div className="modal-overlay">
      <div className="modal-content">
        <div className="modal-header">
          <h2>{getActionTitle()}</h2>
          <button className="modal-close-button" onClick={onClose}>
            ✕
          </button>
        </div>

        <div className="modal-body">
          <p className="modal-description">{getActionDescription()}</p>

          <form onSubmit={handleSubmit}>
            {/* Notes Section */}
            <div className="form-section">
              <label htmlFor="notes" className="form-label">
                Notes / Comments <span className="required">*</span>
              </label>
              <p className="form-hint">
                {action === "Confirm" && "Add notes about the confirmation (e.g., 'Please arrive 15 minutes early')."}
                {action === "Complete" && "Add completion notes for the finished appointment."}
                {action === "Reject" && "Explain why the appointment is being rejected (e.g., 'Mechanic unavailable')."}
                {action === "Reschedule" && "Provide a reason for rescheduling if applicable."}
              </p>
              <textarea
                id="notes"
                className="field-input form-textarea"
                placeholder="Enter your notes here..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows="4"
              />
            </div>

            {/* Reschedule Section */}
            {action === "Reschedule" && (
              <div className="form-section">
                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="new-date" className="form-label">
                      New Date <span className="required">*</span>
                    </label>
                    <input
                      id="new-date"
                      type="date"
                      className="field-input"
                      value={newDate}
                      onChange={(e) => setNewDate(e.target.value)}
                      min={getTodayDate()}
                    />
                  </div>

                  <div className="form-group">
                    <label htmlFor="new-time" className="form-label">
                      New Time <span className="required">*</span>
                    </label>
                    <input
                      id="new-time"
                      type="time"
                      className="field-input"
                      value={newTime}
                      onChange={(e) => setNewTime(e.target.value)}
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Error Message */}
            {error && <div className="error-message">{error}</div>}

            {/* Modal Actions */}
            <div className="modal-actions">
              <button
                type="button"
                className="app-button-secondary"
                onClick={onClose}
                disabled={isSubmitting}
              >
                Cancel
              </button>
              <button
                type="submit"
                className={`app-button ${
                  action === "Reject" ? "app-button-danger" : ""
                }`}
                disabled={isSubmitting}
              >
                {isSubmitting ? "Processing..." : getActionTitle()}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
