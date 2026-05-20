import { useCallback, useEffect, useMemo, useState } from "react";
import DataTable from "../../components/DataTable";
import KpiCard from "../../components/KpiCard";
import {
  deriveCustomerMetrics,
  getCustomerReportsData,
} from "../../services/customerReportsService";

const reportTabs = [
  { key: "top-spenders", label: "Top Spenders" },
  { key: "regulars", label: "Regular Customers" },
  { key: "pending-credits", label: "Pending Credits" },
];

function formatCurrency(value) {
  return `NPR ${Number(value || 0).toLocaleString("en-US")}`;
}

function formatDate(value) {
  return value && String(value).trim() ? value : "—";
}

function CustomerReports() {
  const [reportSource, setReportSource] = useState({
    customers: [],
    serviceHistory: [],
    salesInvoices: [],
  });
  const [activeTab, setActiveTab] = useState("top-spenders");
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const loadReports = useCallback(async () => {
    setIsLoading(true);
    setLoadError("");
    try {
      const data = await getCustomerReportsData();
      setReportSource(data);
    } catch (error) {
      setReportSource({ customers: [], serviceHistory: [], salesInvoices: [] });
      setLoadError(error?.message || "Unable to load customer reports.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadReports();
  }, [loadReports]);

  const customerMetrics = useMemo(
    () =>
      deriveCustomerMetrics(
        reportSource.customers,
        reportSource.serviceHistory,
        reportSource.salesInvoices,
      ),
    [reportSource],
  );

  const topSpenders = useMemo(
    () =>
      [...customerMetrics]
        .filter((customer) => customer.totalSpend > 0)
        .sort((a, b) => b.totalSpend - a.totalSpend),
    [customerMetrics],
  );

  const regulars = useMemo(
    () =>
      [...customerMetrics]
        .filter((customer) => customer.purchaseCount >= 2)
        .sort(
          (a, b) =>
            b.purchaseCount - a.purchaseCount || b.totalSpend - a.totalSpend,
        ),
    [customerMetrics],
  );

  const pendingCredits = useMemo(
    () =>
      [...customerMetrics]
        .filter((customer) => customer.creditBalance > 0)
        .sort((a, b) => b.creditBalance - a.creditBalance),
    [customerMetrics],
  );

  const totalRevenue = useMemo(
    () =>
      customerMetrics.reduce(
        (sum, customer) => sum + Number(customer.totalSpend || 0),
        0,
      ),
    [customerMetrics],
  );

  const totalCredit = useMemo(
    () =>
      pendingCredits.reduce(
        (sum, customer) => sum + Number(customer.creditBalance || 0),
        0,
      ),
    [pendingCredits],
  );

  const avgSpend = useMemo(
    () =>
      customerMetrics.length > 0
        ? Math.round(totalRevenue / customerMetrics.length)
        : 0,
    [customerMetrics, totalRevenue],
  );

  const topSpenderRows = topSpenders.map((customer, index) => [
    `#${index + 1}`,
    customer.fullName,
    customer.phone || "—",
    customer.vehicle?.registrationNumber || "—",
    formatCurrency(customer.totalSpend),
    formatDate(customer.latestPurchaseDate || customer.lastVisit),
  ]);

  const regularRows = regulars.map((customer) => [
    customer.fullName,
    customer.phone || "—",
    customer.vehicle?.registrationNumber || "—",
    customer.purchaseCount,
    formatCurrency(customer.totalSpend),
    formatDate(customer.registeredDate),
    formatDate(customer.latestPurchaseDate || customer.lastVisit),
  ]);

  const creditRows = pendingCredits.map((customer) => [
    customer.fullName,
    customer.phone || "—",
    customer.email || "—",
    formatCurrency(customer.creditBalance),
    customer.creditInvoiceCount,
    formatDate(customer.latestPurchaseDate || customer.lastVisit),
    formatDate(customer.registeredDate),
  ]);

  const activeRows =
    activeTab === "top-spenders"
      ? topSpenderRows
      : activeTab === "regulars"
        ? regularRows
        : creditRows;

  const activeColumns =
    activeTab === "top-spenders"
      ? ["Rank", "Name", "Phone", "Vehicle No.", "Total Spend", "Last Purchase"]
      : activeTab === "regulars"
        ? [
            "Name",
            "Phone",
            "Vehicle No.",
            "Purchases",
            "Total Spend",
            "Since",
            "Last Purchase",
          ]
        : [
            "Name",
            "Phone",
            "Email",
            "Credit Balance",
            "Credit Invoices",
            "Last Purchase",
            "Since",
          ];

  const activeTitle =
    activeTab === "top-spenders"
      ? "Top Spenders — Ranked by Total Spend"
      : activeTab === "regulars"
        ? "Regular Customers — Repeat Purchases"
        : "Pending Credits — Outstanding Balances";

  return (
    <>
      <section className="page-header">
        <p className="eyebrow-text">Reports</p>
        <h1>Customer Reports</h1>
        <p className="muted-text">
          Identify top spenders, regular customers, and pending credit balances.
        </p>
      </section>

      <section className="kpi-grid">
        <KpiCard
          title="Total Customers"
          value={`${customerMetrics.length}`}
          hint="In system"
        />
        <KpiCard
          title="Total Revenue"
          value={formatCurrency(totalRevenue)}
          hint="All-time customer spend"
        />
        <KpiCard
          title="Average Spend"
          value={formatCurrency(avgSpend)}
          hint="Per customer"
        />
        <KpiCard
          title="Outstanding Credit"
          value={formatCurrency(totalCredit)}
          hint={`${pendingCredits.length} customers with balances`}
        />
      </section>

      <article className="surface-card section-card">
        <div
          className="segment-control"
          role="tablist"
          aria-label="Report type"
        >
          {reportTabs.map((tab) => (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.key}
              className={
                activeTab === tab.key
                  ? "segment-button segment-button-active"
                  : "segment-button"
              }
              onClick={() => setActiveTab(tab.key)}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </article>

      {loadError && (
        <section className="sync-banner sync-banner-warn">
          <p>{loadError}</p>
        </section>
      )}

      {isLoading ? (
        <article className="surface-card section-card">
          <p className="muted-text">Loading customer reports...</p>
        </article>
      ) : activeRows.length === 0 ? (
        <article className="surface-card section-card">
          <p className="muted-text">
            {activeTab === "top-spenders"
              ? "No customer purchases recorded yet."
              : activeTab === "regulars"
                ? "No repeat customers yet (requires 2+ purchases)."
                : "No customers with outstanding credit balances."}
          </p>
        </article>
      ) : (
        <DataTable title={activeTitle} columns={activeColumns} rows={activeRows} />
      )}
    </>
  );
}

export default CustomerReports;
