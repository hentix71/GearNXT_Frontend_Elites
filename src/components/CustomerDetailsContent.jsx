import { Link } from "react-router-dom";
import CustomerVehiclesPanel from "./CustomerVehiclesPanel";
import DataTable from "./DataTable";
import KpiCard from "./KpiCard";

function fmt(v) {
  return `NPR ${Number(v || 0).toLocaleString("en-US")}`;
}

export default function CustomerDetailsContent({
  customer,
  serviceHistory = [],
  salesInvoices = [],
  backTo,
  backLabel = "← Back to Search",
  moduleLabel = "Staff · Customer Details",
}) {
  if (!customer) {
    return null;
  }

  const totalSpent = serviceHistory.reduce((sum, entry) => sum + Number(entry.amount || 0), 0);

  const historyRows = serviceHistory.map((entry) => [
    entry.invoiceNumber,
    entry.date,
    entry.type,
    entry.item,
    fmt(entry.amount),
    <span
      key={`st-${entry.id}`}
      style={{
        color: entry.status === "Credit" ? "#b45309" : "#15803d",
        fontWeight: 550,
      }}
    >
      {entry.status}
    </span>,
  ]);

  const invoiceRows = salesInvoices.map((invoice) => [
    invoice.invoiceNumber,
    invoice.date,
    invoice.items.map((item) => `${item.partName} ×${item.quantity}`).join(", "),
    fmt(invoice.subtotal),
    invoice.discountApplied ? `−${fmt(invoice.discount)}` : "—",
    fmt(invoice.grandTotal),
    invoice.paymentStatus,
    invoice.emailSent ? "Sent" : "Pending",
  ]);

  return (
    <>
      <section className="page-header">
        <p className="eyebrow-text">{moduleLabel}</p>
        <h1>{customer.fullName}</h1>
        <p className="muted-text">
          Complete profile, vehicle information, and transaction history.
        </p>
      </section>

      <section className="kpi-grid">
        <KpiCard
          title="Total Spent"
          value={fmt(totalSpent)}
          hint={`${serviceHistory.length} transactions`}
        />
        <KpiCard
          title="Credit Balance"
          value={customer.creditBalance > 0 ? fmt(customer.creditBalance) : "—"}
          hint={customer.creditBalance > 0 ? "Outstanding" : "No balance"}
        />
        <KpiCard title="Invoices" value={`${salesInvoices.length}`} hint="Sales invoices" />
        <KpiCard
          title="Last Visit"
          value={customer.lastVisit || "—"}
          hint={`Since ${customer.registeredDate}`}
        />
      </section>

      <div className="customer-detail-grid">
        <article className="surface-card section-card">
          <div className="section-head section-head-tight">
            <h2>Customer Profile</h2>
          </div>
          <div className="detail-list">
            <div className="detail-row">
              <span className="detail-label">Full Name</span>
              <span>{customer.fullName}</span>
            </div>
            <div className="detail-row">
              <span className="detail-label">Email</span>
              <span>{customer.email}</span>
            </div>
            <div className="detail-row">
              <span className="detail-label">Phone</span>
              <span>{customer.phone}</span>
            </div>
            <div className="detail-row">
              <span className="detail-label">Address</span>
              <span>{customer.address}</span>
            </div>
            <div className="detail-row">
              <span className="detail-label">Registered</span>
              <span>{customer.registeredDate}</span>
            </div>
            <div className="detail-row">
              <span className="detail-label">Last Visit</span>
              <span>{customer.lastVisit}</span>
            </div>
            <div className="detail-row">
              <span className="detail-label">Total Spend</span>
              <span style={{ fontWeight: 600 }}>{fmt(totalSpent)}</span>
            </div>
            {customer.creditBalance > 0 && (
              <div className="detail-row detail-row-warn">
                <span className="detail-label">Credit Balance</span>
                <span style={{ fontWeight: 600, color: "#b42318" }}>
                  {fmt(customer.creditBalance)}
                </span>
              </div>
            )}
          </div>
        </article>

        <CustomerVehiclesPanel
          vehicles={
            customer.vehicles?.length
              ? customer.vehicles
              : customer.vehicle?.registrationNumber ||
                  customer.vehicle?.make ||
                  customer.vehicle?.model
                ? [customer.vehicle]
                : []
          }
        />
      </div>

      <DataTable
        title="Purchase & Service History"
        columns={["Invoice #", "Date", "Type", "Item", "Amount", "Status"]}
        rows={historyRows}
      />

      {invoiceRows.length > 0 && (
        <DataTable
          title="Sales Invoices"
          columns={["Invoice #", "Date", "Items", "Subtotal", "Discount", "Total", "Payment", "Email"]}
          rows={invoiceRows}
        />
      )}

      {backTo && (
        <div style={{ paddingTop: "0.25rem" }}>
          <Link
            to={backTo}
            className="app-button app-button-secondary"
            style={{ width: "fit-content" }}
          >
            {backLabel}
          </Link>
        </div>
      )}
    </>
  );
}