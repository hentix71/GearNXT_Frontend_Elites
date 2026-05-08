function DashboardIcon({ name }) {
  const icons = {
    calendar: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden="true">
        <rect x="3" y="4" width="18" height="18" rx="2" />
        <path d="M16 2v4M8 2v4M3 10h18" />
      </svg>
    ),
    receipt: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden="true">
        <path d="M6 2h12v20l-3-2-3 2-3-2-3 2V2z" />
        <path d="M9 7h6M9 11h6" />
      </svg>
    ),
    wallet: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden="true">
        <path d="M3 7h18v12H3V7z" />
        <path d="M3 11h18M16 15h2" />
        <path d="M17 3v4" />
      </svg>
    ),
    gift: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden="true">
        <rect x="3" y="8" width="18" height="13" rx="2" />
        <path d="M12 8v13M3 12h18M12 8c-2-3-4-3-4 0s2 3 4 3 4-3 4 0-2-3-4-3-4 0 2 3 4 3z" />
      </svg>
    ),
  };

  return <span className="customer-metric-icon">{icons[name] || icons.receipt}</span>;
}

function CurrencyValue({ amount }) {
  return (
    <>
      <span className="currency-prefix">NPR</span>
      <span className="currency-amount numeric-text">{amount}</span>
    </>
  );
}

function CustomerMetricCard({
  title,
  value,
  hint,
  onClick,
  icon,
  variant = "blue",
  currencyAmount,
}) {
  const Wrapper = onClick ? "button" : "article";

  return (
    <Wrapper
      type={onClick ? "button" : undefined}
      className={`customer-metric-card customer-metric-card-${variant} customer-apple-metric${onClick ? " customer-metric-card-clickable" : ""}`}
      onClick={onClick}
    >
      <div className="customer-metric-top">
        <DashboardIcon name={icon} />
        <p className="customer-metric-label">{title}</p>
        {onClick ? (
          <span className="customer-metric-chevron" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="m9 6 6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
        ) : null}
      </div>
      <p className="customer-metric-value">
        {currencyAmount != null ? (
          <CurrencyValue amount={currencyAmount} />
        ) : (
          <span className="numeric-text">{value}</span>
        )}
      </p>
      {hint && <p className="customer-metric-hint">{hint}</p>}
    </Wrapper>
  );
}

export default CustomerMetricCard;
