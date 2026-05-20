import { useEffect, useState } from "react";
import DataTable from "../../components/DataTable";
import KpiCard from "../../components/KpiCard";
import { getLoyaltyReport } from "../../services/loyaltyService";

function formatCurrency(value) {
  return `NPR ${Number(value || 0).toLocaleString("en-US")}`;
}

function LoyaltyReports() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [reportData, setReportData] = useState(null);

  useEffect(() => {
    let cancelled = false;

    async function loadReport() {
      setLoading(true);
      setError(null);
      try {
        const data = await getLoyaltyReport();
        if (!cancelled) {
          setReportData(data);
        }
      } catch (err) {
        if (!cancelled) {
          setReportData(null);
          setError(err.message || "Unable to load loyalty report.");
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
  }, []);

  if (loading) {
    return (
      <>
        <section className="page-header">
          <p className="eyebrow-text">Reports</p>
          <h1>Loyalty Reports</h1>
          <p className="muted-text">Track customer loyalty and discount activity.</p>
        </section>
        <div className="loading-state" style={{ textAlign: "center", padding: "2rem" }}>
          <p className="muted-text">Loading loyalty data...</p>
        </div>
      </>
    );
  }

  const loyaltyThreshold = reportData?.loyaltyThreshold ?? 0;
  const loyaltyDiscountPercent = reportData?.loyaltyDiscountPercent ?? 0;

  const topBeneficiaryRows = (reportData?.topBeneficiaries || []).map((item) => [
    item.customer,
    `${item.invoices}`,
    formatCurrency(item.totalSpend),
    formatCurrency(item.totalSaved),
  ]);

  return (
    <>
      <section className="page-header">
        <p className="eyebrow-text">Reports</p>
        <h1>Loyalty Reports</h1>
        <p className="muted-text">Track customer loyalty and discount activity.</p>
      </section>

      {error && (
        <section className="sync-banner sync-banner-warn">
          <p>{error}</p>
        </section>
      )}

      {!reportData ? null : (
      <>
      <section className="kpi-grid">
        <KpiCard
          title="Total Beneficiaries"
          value={`${reportData.totalBeneficiaries || 0}`}
          hint="Customers who qualify"
        />
        <KpiCard
          title="Total Discounts Given"
          value={formatCurrency(reportData.totalDiscounts || 0)}
          hint="Loyalty savings"
        />
        <KpiCard
          title="Invoices With Discount"
          value={`${reportData.invoicesWithDiscount || 0}`}
          hint="Discounted transactions"
        />
        <KpiCard
          title="Average Discount"
          value={formatCurrency(reportData.averageDiscount || 0)}
          hint={`${loyaltyDiscountPercent}% on purchases > ${formatCurrency(loyaltyThreshold)}`}
        />
      </section>

      {reportData.topBeneficiaries && reportData.topBeneficiaries.length > 0 ? (
        <DataTable
          title="Top Loyal Beneficiaries"
          columns={["Customer", "Invoices", "Total Spend", "Total Saved"]}
          rows={topBeneficiaryRows}
        />
      ) : (
        <article className="surface-card section-card">
          <div className="section-head section-head-tight">
            <h2>Top Loyal Beneficiaries</h2>
            <p className="muted-text">
              Customers who have received loyalty discounts
            </p>
          </div>
          <div style={{ textAlign: "center", padding: "2rem", color: "var(--text-secondary)" }}>
            <p>No beneficiaries yet. Encourage customers to spend over {formatCurrency(loyaltyThreshold)} to unlock {loyaltyDiscountPercent}% loyalty discounts.</p>
          </div>
        </article>
      )}
      </>
      )}
    </>
  );
}

export default LoyaltyReports;
