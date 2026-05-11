export default function StarRating({ rating, max = 5 }) {
  const value = Math.min(max, Math.max(0, Number(rating) || 0));
  return (
    <span className="review-stars" aria-label={`${value} out of ${max} stars`}>
      {Array.from({ length: max }, (_, i) => i + 1).map((n) => (
        <span
          key={n}
          className={n <= value ? "review-star review-star-filled" : "review-star"}
          aria-hidden
        >
          ★
        </span>
      ))}
    </span>
  );
}
