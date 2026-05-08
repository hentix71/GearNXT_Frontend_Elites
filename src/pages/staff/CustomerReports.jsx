import { useEffect, useMemo, useState } from "react";
import DataTable from "../../components/DataTable";
import KpiCard from "../../components/KpiCard";
import { deriveCustomerMetrics, getCustomerReportsData } from "../../services/customerReportsService";

function formatCurrency(value) {
  return `NPR ${Number(value || 0).toLocaleString("en-US")}`;
}

function formatDate(value) {
  return value || "—";
}

function escapeCsv(value) {
  return `"${String(value ?? "").replace(/"/g, '""')}"`;
}

function buildCsv(customers) {
  const headers = [
    "Customer",
    "Phone",
    "Email",
    "Vehicle",
    "Total Spend",
    "Purchase Count",
    "Credit Balance",
    "Overdue Balance",
    "Overdue Invoices",
    "Last Purchase",
    "Last Visit",
  ];

  const rows = customers.map((customer) => [
    customer.fullName,
    customer.phone,
    customer.email,
    `${customer.vehicle?.make || ""} ${customer.vehicle?.model || ""} ${customer.vehicle?.year || ""}`.trim(),
    customer.totalSpend,
    customer.purchaseCount,
    customer.creditBalance,
    customer.overdueBalance,
    customer.overdueInvoiceCount,
    customer.latestPurchaseDate,
    customer.lastVisit,
  ]);

  return [headers, ...rows].map((row) => row.map(escapeCsv).join(",")).join("\r\n");
}

function CustomerReports() {
  const [reportSource, setReportSource] = useState({ customers: [], serviceHistory: [], salesInvoices: [] });
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    let mounted = true;

    async function loadReports() {
      setLoading(true);
      setLoadError("");
      try {
        const data = await getCustomerReportsData();
        if (mounted) {
          setReportSource(data);
        }
      } catch (err) {
        if (mounted) {
          setReportSource({ customers: [], serviceHistory: [], salesInvoices: [] });
          setLoadError(err.message || "Unable to load customer reports.");
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    }

    loadReports();

    return () => {
      mounted = false;
    };
  }, []);

  const customerMetrics = useMemo(
    () => deriveCustomerMetrics(reportSource.customers, reportSource.serviceHistory, reportSource.salesInvoices),
    [reportSource],
  );

  const topSpenders = useMemo(
    () => [...customerMetrics].sort((a, b) => b.totalSpend - a.totalSpend),
    [customerMetrics],
  );

  const regularCustomers = useMemo(
    () =>
      [...customerMetrics]
        .filter((customer) => customer.purchaseCount >= 2)
        .sort((a, b) => b.purchaseCount - a.purchaseCount || b.totalSpend - a.totalSpend),
    [customerMetrics],
  );

  const overdueCustomers = useMemo(
    () =>
      [...customerMetrics]
        .filter((customer) => customer.overdueBalance > 0)
        .sort((a, b) => b.overdueBalance - a.overdueBalance),
    [customerMetrics],
  );

  const totalRevenue = useMemo(
    () => customerMetrics.reduce((sum, customer) => sum + Number(customer.totalSpend || 0), 0),
    [customerMetrics],
  );

  const totalPurchases = useMemo(
    () => customerMetrics.reduce((sum, customer) => sum + Number(customer.purchaseCount || 0), 0),
    [customerMetrics],
  );

  const totalOverdue = useMemo(
    () => overdueCustomers.reduce((sum, customer) => sum + Number(customer.overdueBalance || 0), 0),
    [overdueCustomers],
  );

  const topSpenderRows = topSpenders.map((customer, index) => [
    `#${index + 1}`,
    customer.fullName,
    customer.purchaseCount,
    formatCurrency(customer.totalSpend),
    formatDate(customer.latestPurchaseDate),
    formatCurrency(customer.creditBalance),
  ]);

  const regularRows = regularCustomers.map((customer) => [
    customer.fullName,
    customer.purchaseCount,
    formatCurrency(customer.totalSpend),
    formatDate(customer.registeredDate),
    formatDate(customer.latestPurchaseDate),
  ]);

  const overdueRows = overdueCustomers.map((customer) => [
    customer.fullName,
    customer.phone,
    customer.email,
    formatCurrency(customer.overdueBalance),
    customer.overdueInvoiceCount,
    formatDate(customer.oldestDueDate),
    formatDate(customer.latestPurchaseDate),
  ]);

  function exportCsv() {
    const csv = buildCsv(customerMetrics);
    const blob = new Blob([`\ufeff${csv}`], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `customer-reports-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
  }

  return (
    <>
      <section className="page-header report-hero surface-card">
        <div className="report-hero-copy">
          <p className="eyebrow-text">Staff · Reports</p>
          <h1>Customer Reports</h1>
          <p className="muted-text">
            Review top spenders, regular customers, and overdue payment accounts in one place.
          </p>
        </div>
        <div className="report-hero-actions">
          <button type="button" className="app-button app-button-secondary report-export-button" onClick={exportCsv} disabled={loading}>
            Export as CSV
          </button>
        </div>
      </section>

      {loadError && (
        <section className="sync-banner sync-banner-warn">
          <p>{loadError}</p>
        </section>
      )}

      <section className="kpi-grid kpi-grid-compact-four report-kpi-grid">
        <KpiCard title="Customers" value={`${customerMetrics.length}`} hint="Active records" />
        <KpiCard title="Total Revenue" value={formatCurrency(totalRevenue)} hint="All customer spend" />
        <KpiCard title="Total Purchases" value={`${totalPurchases}`} hint="All recorded purchases" />
        <KpiCard title="Overdue Balance" value={formatCurrency(totalOverdue)} hint={`${overdueCustomers.length} customers overdue`} />
      </section>

      {loading ? (
        <article className="surface-card section-card">
          <p className="muted-text">Loading customer reports…</p>
        </article>
      ) : (
      <>
      <article className="surface-card section-card report-section-card">
        <div className="section-head section-head-tight section-head-row">
          <h2>Top Spender Report</h2>
          <span className="report-section-badge">Ranked by total purchase value</span>
        </div>
        <p className="muted-text report-section-copy">
          Customers ordered by total spend.
        </p>
        <DataTable
          title="Top Spenders — Ranked by Total Spend"
          columns={[
            "Rank",
            "Customer",
            "Purchases",
            "Total Spend",
            "Last Purchase",
            "Credit Balance",
          ]}
          rows={topSpenderRows}
        />
      </article>

      <article className="surface-card section-card report-section-card">
        <div className="section-head section-head-tight section-head-row">
          <h2>Regular Customer Report</h2>
          <span className="report-section-badge">Frequent buyers and repeat customers</span>
        </div>
        <p className="muted-text report-section-copy">
          Customers with repeat purchases and total purchase counts.
        </p>
        <DataTable
          title="Regular Customers — Total Purchase Count"
          columns={[
            "Customer",
            "Purchases",
            "Total Spend",
            "Registered",
            "Last Purchase",
          ]}
          rows={regularRows}
        />
      </article>

      <article className="surface-card section-card report-section-card">
        <div className="section-head section-head-tight section-head-row">
          <h2>Overdue Payment Customers</h2>
          <span className="report-section-badge report-section-badge-warn">Requires follow-up</span>
        </div>
        <p className="muted-text report-section-copy">
          Customers with unpaid balances and overdue invoices.
        </p>
        <DataTable
          title="Overdue Customers — Outstanding Credit Accounts"
          columns={[
            "Customer",
            "Phone",
            "Email",
            "Overdue Balance",
            "Overdue Invoices",
            "Oldest Due",
            "Last Purchase",
          ]}
          rows={overdueRows}
        />
      </article>
      </>
      )}
    </>
  );
}

export default CustomerReports;
