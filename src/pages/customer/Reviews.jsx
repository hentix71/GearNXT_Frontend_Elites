import { useEffect, useState } from "react";
import { useCustomerPortal } from "../../hooks/useCustomerPortal";
import {
  getAllCustomerReviews,
  submitCustomerReview,
} from "../../services/customerPortalService";

function Reviews() {
  const { ready, error: portalError } = useCustomerPortal();
  const [allReviews, setAllReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [success, setSuccess] = useState("");
  const [reviewError, setReviewError] = useState("");
  const [isSubmittingReview, setIsSubmittingReview] = useState(false);

  useEffect(() => {
    if (!ready) return;
    refreshAllReviews();
  }, [ready]);

  async function refreshAllReviews() {
    setLoading(true);
    setLoadError("");
    try {
      const all = await getAllCustomerReviews();
      setAllReviews(all);
    } catch (err) {
      setLoadError(err.message || "Failed to load reviews.");
      setAllReviews([]);
    } finally {
      setLoading(false);
    }
  }

  async function submitReview() {
    if (rating < 1 || rating > 5 || !comment.trim()) {
      setReviewError("Please select a rating and write a comment");
      return;
    }

    setIsSubmittingReview(true);
    setReviewError("");
    setSuccess("");

    try {
      await submitCustomerReview({ rating, comment });
      setSuccess("Thank you! Your review has been submitted.");
      setRating(0);
      setComment("");
      await refreshAllReviews();
      setTimeout(() => {
        setShowForm(false);
        setSuccess("");
      }, 2000);
    } catch (err) {
      if (err.status === 409) {
        const nextDate = err.body?.nextAllowed
          ? new Date(err.body.nextAllowed).toLocaleDateString("en-GB", {
              day: "2-digit",
              month: "long",
              year: "numeric",
            })
          : "next month";
        setReviewError(`You can only submit one review per month. Available after ${nextDate}.`);
      } else {
        setReviewError(err.message || "Failed to submit review");
      }
    } finally {
      setIsSubmittingReview(false);
    }
  }

  function closeForm() {
    setShowForm(false);
    setRating(0);
    setComment("");
    setReviewError("");
    setSuccess("");
  }

  if (!ready || loading) {
    return (
      <section className="page-header">
        <p className="muted-text">{portalError || "Loading reviews…"}</p>
      </section>
    );
  }

  return (
    <>
      <section className="page-header">
        <p className="eyebrow-text">Customer</p>
        <h1>Customer Reviews</h1>
        <p className="muted-text">See what other customers think about our services.</p>
      </section>

      {loadError && (
        <section className="sync-banner sync-banner-warn">
          <p>{loadError}</p>
        </section>
      )}

      <section className="surface-card section-card">
        <div className="section-head section-head-tight section-head-row">
          <div>
            <h2>Community Reviews</h2>
            <p className="muted-text">
              {allReviews.length} review{allReviews.length !== 1 ? "s" : ""} from customers
            </p>
          </div>
          <button type="button" className="app-button" onClick={() => setShowForm(true)}>
            Add Your Review
          </button>
        </div>

        {allReviews.length === 0 ? (
          <p className="muted-text reviews-empty">
            No reviews yet. Be the first to share your experience!
          </p>
        ) : (
          <div className="review-card-grid">
            {allReviews.map((review) => (
              <article key={review.id} className="review-card">
                <p className="review-stars" aria-label={`${review.rating} out of 5 stars`}>
                  {"★".repeat(review.rating)}
                  {"☆".repeat(5 - review.rating)}
                </p>
                <p className="review-quote">&ldquo;{review.comment}&rdquo;</p>
                <p className="muted-text review-meta">
                  {review.customerName || `Customer #${review.customerId}`} · {review.date}
                </p>
              </article>
            ))}
          </div>
        )}
      </section>

      {showForm && (
        <div className="modal-overlay" role="presentation" onClick={closeForm}>
          <div
            className="modal-card surface-card"
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="section-head section-head-tight section-head-row">
              <h2>Share Your Review</h2>
              <button type="button" className="row-button" onClick={closeForm}>
                Close
              </button>
            </div>

            <div className="rating-picker">
              <span className="rating-picker-label">Rating</span>
              <div className="rating-stars" role="group" aria-label="Rating">
                {[1, 2, 3, 4, 5].map((s) => (
                  <button
                    key={s}
                    type="button"
                    className={`rating-star-btn${s <= rating ? " rating-star-btn-active" : ""}`}
                    onClick={() => setRating(s)}
                    aria-label={`${s} stars`}
                    aria-pressed={s <= rating}
                  >
                    ★
                  </button>
                ))}
              </div>
            </div>

            <label className="field-wrap field-wrap-wide">
              Your Comment
              <textarea
                className="field-input"
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                rows={5}
                placeholder="Tell us about your experience..."
              />
            </label>

            {reviewError && <p className="auth-error">{reviewError}</p>}
            {success && (
              <section className="sync-banner sync-banner-ok sync-banner-spaced">
                <p>{success}</p>
              </section>
            )}

            <div className="row-actions">
              <button type="button" className="row-button" onClick={closeForm}>
                Cancel
              </button>
              <button
                type="button"
                className="app-button"
                onClick={submitReview}
                disabled={isSubmittingReview}
              >
                {isSubmittingReview ? "Submitting…" : "Submit Review"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default Reviews;
