import { useCallback, useEffect, useMemo, useState } from "react";
import DataTable from "../../components/DataTable";
import KpiCard from "../../components/KpiCard";
import {
  getAuditLogs,
  getPurchases,
  getSalesSummary,
  getCredits,
} from "../../services/auditLogsService";

function formatTimestamp(value) {
  if (!value) return "—";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return parsed.toLocaleString("en-US", {
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function AuditLogsPage() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [actionFilter, setActionFilter] = useState("");
  const [userFilter, setUserFilter] = useState("");
  const [limit, setLimit] = useState(100);
  const [activeTab, setActiveTab] = useState("activity");

  // purchases
  const [purchases, setPurchases] = useState([]);
  const [purchaseVendor, setPurchaseVendor] = useState("");
  const [purchaseStart, setPurchaseStart] = useState("");
  const [purchaseEnd, setPurchaseEnd] = useState("");

  // sales
  const [salesData, setSalesData] = useState({ invoices: [], staffTotals: [], overallTotal: 0 });
  const [salesStart, setSalesStart] = useState("");
  const [salesEnd, setSalesEnd] = useState("");
  const [salesStaff, setSalesStaff] = useState("");

  // credits
  const [creditsData, setCreditsData] = useState({ payments: [], unpaidByCustomer: [] });
  const [creditsOnlyUnpaid, setCreditsOnlyUnpaid] = useState(false);

  const loadLogs = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      const data = await getAuditLogs({
        limit,
        action: actionFilter.trim() || undefined,
        user: userFilter.trim() || undefined,
      });
      setLogs(data);
    } catch (err) {
      setLogs([]);
      setLoadError(err.message || "Failed to load audit logs.");
    } finally {
      setLoading(false);
    }
  }, [limit, actionFilter, userFilter]);

  const loadPurchases = useCallback(async () => {
    try {
      const data = await getPurchases({
        limit: 200,
        startDate: purchaseStart || undefined,
        endDate: purchaseEnd || undefined,
        vendor: purchaseVendor || undefined,
      });
      setPurchases(data);
    } catch (err) {
      setPurchases([]);
    }
  }, [purchaseVendor, purchaseStart, purchaseEnd]);

  const loadSales = useCallback(async () => {
    try {
      const data = await getSalesSummary({
        limit: 200,
        startDate: salesStart || undefined,
        endDate: salesEnd || undefined,
        staffId: salesStaff ? Number(salesStaff) : undefined,
      });
      setSalesData({ invoices: data.invoices || [], staffTotals: data.staffTotals || [], overallTotal: data.overallTotal || 0 });
    } catch (err) {
      setSalesData({ invoices: [], staffTotals: [], overallTotal: 0 });
    }
  }, [salesStart, salesEnd, salesStaff]);

  const loadCredits = useCallback(async () => {
    try {
      const data = await getCredits({ limit: 200, onlyUnpaid: creditsOnlyUnpaid || undefined });
      setCreditsData({ payments: data.payments || [], unpaidByCustomer: data.unpaidByCustomer || [] });
    } catch (err) {
      setCreditsData({ payments: [], unpaidByCustomer: [] });
    }
  }, [creditsOnlyUnpaid]);

  useEffect(() => {
    // load main activity by default and prefetch other lists
    loadLogs();
    loadPurchases();
    loadSales();
    loadCredits();
  }, [loadLogs]);

  const uniqueUsers = useMemo(() => [...new Set(logs.map((log) => log.user).filter(Boolean))].length, [logs]);

  const uniqueActions = useMemo(() => [...new Set(logs.map((log) => log.action).filter(Boolean))].length, [logs]);

  const purchasesTotal = useMemo(() => purchases.reduce((s, p) => s + (Number(p.totalAmount) || 0), 0), [purchases]);

  const creditsUnpaidTotal = useMemo(() => {
    return (creditsData.unpaidByCustomer || []).reduce((s, c) => s + (Number(c.unpaidTotal) || 0), 0);
  }, [creditsData]);

  const tableRows = useMemo(
    () =>
      logs.map((log) => [
        formatTimestamp(log.timestamp),
        log.action,
        log.user,
        log.target,
        log.details || "—",
      ]),
    [logs],
  );

  return (
    <>
      <section className="page-header">
        <p className="eyebrow-text">Admin · Audit</p>
        <h1>Audit Logs</h1>
        <p className="muted-text">
          System activity trail for sales, purchases, and administrative actions.
        </p>
      </section>

      {loadError && (
        <section className="sync-banner sync-banner-warn">
          <p>{loadError}</p>
        </section>
      )}

      <section className="kpi-grid">
        <KpiCard title="Total Sales" value={`NPR ${Number(salesData.overallTotal || 0).toLocaleString()}`} hint="Combined across staff" />
        <KpiCard title="Purchase Spend" value={`NPR ${Number(purchasesTotal || 0).toLocaleString()}`} hint="Recent purchase invoices" />
        <KpiCard title="Credit Outstanding" value={`NPR ${Number(creditsUnpaidTotal || 0).toLocaleString()}`} hint="Amount awaiting credit payments" />
      </section>

      <article className="surface-card section-card">
        <div className="section-head section-head-row credit-section-head">
          <h2>Audit Center</h2>
          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <div className="tab-bar">
              <button className={`tab ${activeTab === "activity" ? "active" : ""}`} onClick={() => setActiveTab("activity")}>Activity</button>
              <button className={`tab ${activeTab === "purchases" ? "active" : ""}`} onClick={() => setActiveTab("purchases")}>Purchases</button>
              <button className={`tab ${activeTab === "sales" ? "active" : ""}`} onClick={() => setActiveTab("sales")}>Sales</button>
              <button className={`tab ${activeTab === "credits" ? "active" : ""}`} onClick={() => setActiveTab("credits")}>Credits</button>
            </div>
          </div>
        </div>

        {activeTab === "activity" && (
          <>
            {loading ? (
              <p className="muted-text credit-empty-state">Loading audit logs…</p>
            ) : logs.length === 0 ? (
              <p className="muted-text credit-empty-state">No audit log entries found.</p>
            ) : (
              <>
                <div className="credit-toolbar" style={{ marginBottom: 12 }}>
                  <input
                    type="search"
                    className="app-input"
                    placeholder="Filter by action…"
                    value={actionFilter}
                    onChange={(event) => setActionFilter(event.target.value)}
                    aria-label="Filter by action"
                  />
                  <input
                    type="search"
                    className="app-input"
                    placeholder="Filter by user…"
                    value={userFilter}
                    onChange={(event) => setUserFilter(event.target.value)}
                    aria-label="Filter by user"
                  />
                  <select
                    className="app-input"
                    value={limit}
                    onChange={(event) => setLimit(Number(event.target.value))}
                    aria-label="Result limit"
                  >
                    <option value={50}>50 entries</option>
                    <option value={100}>100 entries</option>
                    <option value={200}>200 entries</option>
                  </select>
                  <button type="button" className="app-button app-button-secondary" onClick={loadLogs}>
                    Refresh
                  </button>
                </div>
                <DataTable
                  title="Audit Trail"
                  columns={["Timestamp", "Action", "User", "Target", "Details"]}
                  rows={tableRows}
                />
              </>
            )}
          </>
        )}

        {activeTab === "purchases" && (
          <>
            <div className="credit-toolbar" style={{ marginBottom: 12 }}>
              <input
                type="search"
                className="app-input"
                placeholder="Filter by vendor…"
                value={purchaseVendor}
                onChange={(e) => setPurchaseVendor(e.target.value)}
                aria-label="Filter by vendor"
              />
              <input type="date" className="app-input" value={purchaseStart} onChange={(e) => setPurchaseStart(e.target.value)} />
              <input type="date" className="app-input" value={purchaseEnd} onChange={(e) => setPurchaseEnd(e.target.value)} />
              <button type="button" className="app-button app-button-secondary" onClick={loadPurchases}>Filter</button>
            </div>
            {purchases.length === 0 ? (
              <p className="muted-text credit-empty-state">No purchases found.</p>
            ) : (
              <DataTable
                title="Purchases"
                columns={["Date", "Vendor", "Total", "Items", "Status"]}
                rows={purchases.map((p) => [p.invoiceDate, p.vendor, `NPR ${Number(p.totalAmount).toLocaleString()}`, String(p.itemsCount), p.status])}
              />
            )}
          </>
        )}

        {activeTab === "sales" && (
          <>
            <div className="credit-toolbar" style={{ marginBottom: 12 }}>
              <input type="date" className="app-input" value={salesStart} onChange={(e) => setSalesStart(e.target.value)} />
              <input type="date" className="app-input" value={salesEnd} onChange={(e) => setSalesEnd(e.target.value)} />
              <input type="number" className="app-input" placeholder="Staff ID" value={salesStaff} onChange={(e) => setSalesStaff(e.target.value)} />
              <button type="button" className="app-button app-button-secondary" onClick={loadSales}>Filter</button>
            </div>
            <div style={{ marginBottom: 12 }}>
              <strong>Overall Sales:</strong> NPR {Number(salesData.overallTotal || 0).toLocaleString()}
            </div>
            {salesData.invoices.length === 0 ? (
              <p className="muted-text credit-empty-state">No sales invoices found.</p>
            ) : (
              <DataTable
                title="Sales Invoices"
                columns={["Date", "Invoice #", "Staff", "Customer", "Total", "Status"]}
                rows={salesData.invoices.map((s) => [s.invoiceDate, s.invoiceNumber, s.staff, s.customer, `NPR ${Number(s.grandTotal).toLocaleString()}`, s.paymentStatus])}
              />
            )}
            <h3 style={{ marginTop: 16 }}>Sales by Staff</h3>
            <DataTable
              title="Staff Totals"
              columns={["Staff", "Total"]}
              rows={(salesData.staffTotals || []).map((t) => [t.staffName || `#${t.staffId}`, `NPR ${Number(t.total || 0).toLocaleString()}`])}
            />
          </>
        )}

        {activeTab === "credits" && (
          <>
            <div className="credit-toolbar" style={{ marginBottom: 12 }}>
              <label style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <input type="checkbox" checked={creditsOnlyUnpaid} onChange={(e) => setCreditsOnlyUnpaid(e.target.checked)} />
                Only unpaid
              </label>
              <button type="button" className="app-button app-button-secondary" onClick={loadCredits}>Filter</button>
            </div>
            {creditsData.payments.length === 0 ? (
              <p className="muted-text credit-empty-state">No credit payments found.</p>
            ) : (
              <DataTable
                title="Credit Payments"
                columns={["Created", "Customer ID", "Amount Due", "Due Date", "Paid"]}
                rows={creditsData.payments.map((c) => [c.createdAt, String(c.customerId), `NPR ${Number(c.amountDue).toLocaleString()}`, c.dueDate, c.isPaid ? `Yes (${c.paidAt})` : "No"]) }
              />
            )}
            <h3 style={{ marginTop: 16 }}>Outstanding by Customer</h3>
            <DataTable
              title="Outstanding Credits"
              columns={["Customer", "Amount Outstanding"]}
              rows={(creditsData.unpaidByCustomer || []).map((c) => [c.customerName || `#${c.customerId}`, `NPR ${Number(c.unpaidTotal || 0).toLocaleString()}`])}
            />
          </>
        )}
      </article>
    </>
  );
}
