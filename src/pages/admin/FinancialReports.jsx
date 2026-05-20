import { useEffect, useState } from "react";
import KpiCard from "../../components/KpiCard";
import { getFinancialReport } from "../../services/reportsService";

const reportRanges = [
  { key: "daily", label: "Daily" },
  { key: "monthly", label: "Monthly" },
  { key: "yearly", label: "Yearly" },
];

function FinancialReports() {
  const [range, setRange] = useState("daily");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [reportData, setReportData] = useState(null);

  useEffect(() => {
    let cancelled = false;

    async function loadReport() {
      setLoading(true);
      setError(null);
      try {
        const data = await getFinancialReport(range);
        if (!cancelled) {
          setReportData(data);
        }
      } catch (err) {
        if (!cancelled) {
          setReportData(null);
          setError(
            err?.message || "Unable to load financial report. Please try again.",
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadReport();

    return () => {
      cancelled = true;
    };
  }, [range]);

  const formatCurrency = (value) => {
    if (typeof value === "string") return value;
    return `NPR ${Number(value || 0).toLocaleString("en-US")}`;
  };

  function TopSellingPartsTable({ parts, emptyMessage }) {
    return (
      <div style={{ marginTop: "1.5rem" }}>
        <h3 style={{ marginBottom: "0.75rem", fontSize: "0.95rem", fontWeight: 600 }}>
          Top Selling Parts
        </h3>
        {parts?.length > 0 ? (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Part Name</th>
                  <th>Quantity Sold</th>
                  <th>Revenue</th>
                </tr>
              </thead>
              <tbody>
                {parts.map((part, idx) => (
                  <tr key={idx}>
                    <td>{part.name}</td>
                    <td>{part.quantity}</td>
                    <td>{formatCurrency(part.revenue)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="muted-text">{emptyMessage}</p>
        )}
      </div>
    );
  }

  return (
    <>
      <section className="page-header">
        <p className="eyebrow-text">Admin</p>
        <h1>Financial Reports</h1>
        <p className="muted-text">
          Revenue, expenses, and profitability at a glance.
        </p>
      </section>

      {error && (
        <section className="sync-banner sync-banner-warn">
          <p>{error}</p>
        </section>
      )}

      {loading && (
        <p className="muted-text">Loading financial data…</p>
      )}

      {!loading && reportData && (
      <section className="kpi-grid">
        <KpiCard
          title="Total Sales"
          value={formatCurrency(reportData.totalSales)}
          hint="Gross revenue"
        />
        <KpiCard
          title="Total Purchases"
          value={formatCurrency(reportData.totalPurchases)}
          hint="Inventory cost"
        />
        <KpiCard
          title="Gross Profit"
          value={formatCurrency(reportData.grossProfit)}
          hint="Sales - Purchases"
        />
        <KpiCard
          title="Profit Margin"
          value={reportData.profitMargin}
          hint="Profitability %"
        />
      </section>
      )}

      <article className="surface-card section-card">
        <div className="section-head section-head-tight">
          <h2>Report Period</h2>
          <p className="muted-text">
            Switch between daily, monthly, and yearly summaries.
          </p>
        </div>

        <div
          className="segment-control segment-control-inline"
          role="group"
          aria-label="Report range"
        >
          {reportRanges.map((item) => (
            <button
              key={item.key}
              type="button"
              className={
                range === item.key
                  ? "segment-button segment-button-active"
                  : "segment-button"
              }
              onClick={() => setRange(item.key)}
              disabled={loading}
            >
              {item.label}
            </button>
          ))}
        </div>

      </article>

      {!loading && reportData && range === "daily" && (
        <article className="surface-card section-card" style={{ marginTop: "1.5rem" }}>
          <div className="section-head section-head-tight">
            <h2>Daily Performance</h2>
            <p className="muted-text">Today's financial overview</p>
          </div>

          <section className="kpi-grid">
            <KpiCard
              title="Today's Revenue"
              value={formatCurrency(reportData.todayRevenue)}
              hint="Sales total"
            />
            <KpiCard
              title="Today's Purchase"
              value={formatCurrency(reportData.todayPurchase)}
              hint="Purchases total"
            />
            <KpiCard
              title="Net Daily Profit"
              value={formatCurrency(reportData.netDailyProfit)}
              hint="Revenue - Purchases"
            />
            <KpiCard
              title="Cash Sales"
              value={formatCurrency(reportData.cashSales)}
              hint="Immediate payment"
            />
          </section>

          <div style={{ marginTop: "1rem", display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
            <div className="surface-card" style={{ padding: "0.85rem" }}>
              <p className="label-text">Credit Sales</p>
              <p className="kpi-value">{formatCurrency(reportData.creditSales)}</p>
              <p className="muted-text kpi-hint">On credit</p>
            </div>
          </div>

          <TopSellingPartsTable
            parts={reportData.topSellingParts}
            emptyMessage="No part sales recorded for today."
          />
        </article>
      )}

      {!loading && reportData && range === "monthly" && (
        <article className="surface-card section-card" style={{ marginTop: "1.5rem" }}>
          <div className="section-head section-head-tight">
            <h2>Monthly Performance</h2>
            <p className="muted-text">This month's financial overview</p>
          </div>

          <section className="kpi-grid">
            <KpiCard
              title="Monthly Revenue"
              value={formatCurrency(reportData.monthlyRevenue)}
              hint="Sales total"
            />
            <KpiCard
              title="Monthly Purchase"
              value={formatCurrency(reportData.monthlyPurchase)}
              hint="Purchases total"
            />
            <KpiCard
              title="Monthly Net Profit"
              value={formatCurrency(reportData.monthlyNetProfit)}
              hint="Revenue - Purchases"
            />
            <KpiCard
              title="Monthly Cash Sales"
              value={formatCurrency(reportData.monthlyCashSales)}
              hint="Immediate payment"
            />
          </section>

          <div style={{ marginTop: "1rem", display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
            <div className="surface-card" style={{ padding: "0.85rem" }}>
              <p className="label-text">Monthly Credit Sales</p>
              <p className="kpi-value">{formatCurrency(reportData.monthlyCreditSales)}</p>
              <p className="muted-text kpi-hint">On credit</p>
            </div>
          </div>

          <TopSellingPartsTable
            parts={reportData.topSellingParts}
            emptyMessage="No part sales recorded this month."
          />
        </article>
      )}

      {!loading && reportData && range === "yearly" && (
        <article className="surface-card section-card" style={{ marginTop: "1.5rem" }}>
          <div className="section-head section-head-tight">
            <h2>Yearly Performance</h2>
            <p className="muted-text">This year's financial overview</p>
          </div>

          <section className="kpi-grid">
            <KpiCard
              title="Yearly Revenue"
              value={formatCurrency(reportData.yearlyRevenue)}
              hint="Sales total"
            />
            <KpiCard
              title="Yearly Purchase"
              value={formatCurrency(reportData.yearlyPurchase)}
              hint="Purchases total"
            />
            <KpiCard
              title="Yearly Net Profit"
              value={formatCurrency(reportData.yearlyNetProfit)}
              hint="Revenue - Purchases"
            />
            <KpiCard
              title="Yearly Cash Sales"
              value={formatCurrency(reportData.yearlyCashSales)}
              hint="Immediate payment"
            />
          </section>

          <div style={{ marginTop: "1rem", display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
            <div className="surface-card" style={{ padding: "0.85rem" }}>
              <p className="label-text">Yearly Credit Sales</p>
              <p className="kpi-value">{formatCurrency(reportData.yearlyCreditSales)}</p>
              <p className="muted-text kpi-hint">On credit</p>
            </div>
          </div>

          <TopSellingPartsTable
            parts={reportData.topSellingParts}
            emptyMessage="No part sales recorded this year."
          />
        </article>
      )}
    </>
  );
}

export default FinancialReports;
