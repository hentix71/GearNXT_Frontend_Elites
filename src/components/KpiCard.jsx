function KpiCard({ title, value, hint, onClick }) {
  const Wrapper = onClick ? "button" : "article";

  return (
    <Wrapper
      className={`surface-card kpi-card ${onClick ? 'kpi-card-button' : ''}`}
      onClick={onClick}
      type={onClick ? 'button' : undefined}
    >
      <p className="label-text">{title}</p>
      <p className="kpi-value">{value}</p>
      <p className="muted-text kpi-hint">{hint}</p>
    </Wrapper>
  );
}

export default KpiCard;
