import { useCallback, useEffect, useMemo, useState } from "react";
import { useLocation } from "react-router-dom";
import CustomerVehiclesPanel from "../../components/CustomerVehiclesPanel";
import DataTable from "../../components/DataTable";
import {
  getCustomers,
  getCustomerHistory,
  searchCustomers,
} from "../../services/customerService";
import { getOutstandingCredits } from "../../services/creditService";

const searchTypes = [
  { key: "name", label: "Name" },
  { key: "phone", label: "Phone" },
  { key: "id", label: "Customer ID" },
  { key: "vehicle", label: "Vehicle Number" },
];

function formatCurrency(value) {
  return `NPR ${Number(value || 0).toLocaleString("en-US")}`;
}

function displayValue(value) {
  return value && String(value).trim() ? value : "—";
}

function formatVehicle(customer) {
  const vehicle = customer.vehicle;
  if (!vehicle?.registrationNumber && !vehicle?.make && !vehicle?.model) {
    return "—";
  }

  const label = `${vehicle.make || ""} ${vehicle.model || ""}`.trim();
  const year = vehicle.year ? ` (${vehicle.year})` : "";
  return label ? `${label}${year}` : vehicle.registrationNumber || "—";
}

function CustomerHistory() {
  const location = useLocation();
  const [allCustomers, setAllCustomers] = useState([]);
  const [searchResults, setSearchResults] = useState(null);
  const [query, setQuery] = useState("");
  const [searchType, setSearchType] = useState("name");
  const [isLoading, setIsLoading] = useState(true);
  const [isSearching, setIsSearching] = useState(false);
  const [loadError, setLoadError] = useState("");

  // Selected customer state
  const [selectedId, setSelectedId] = useState(null);
  const [history, setHistory] = useState([]);
  const [creditHistory, setCreditHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [creditLoading, setCreditLoading] = useState(false);
  const [historyError, setHistoryError] = useState("");

  const loadCustomers = useCallback(async () => {
    setIsLoading(true);
    setLoadError("");
    try {
      const data = await getCustomers();
      setAllCustomers(data);
    } catch (error) {
      setAllCustomers([]);
      setLoadError(error?.message || "Unable to load customers.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCustomers();
  }, [loadCustomers]);

  // Dynamic search with debounce
  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      setSearchResults(null);
      return undefined;
    }

    let cancelled = false;
    const timer = window.setTimeout(async () => {
      setIsSearching(true);
      setLoadError("");
      try {
        const data = await searchCustomers(trimmed, searchType);
        if (!cancelled) {
          setSearchResults(data);
        }
      } catch (error) {
        if (!cancelled) {
          setSearchResults([]);
          setLoadError(error?.message || "Search failed. Please try again.");
        }
      } finally {
        if (!cancelled) {
          setIsSearching(false);
        }
      }
    }, 300);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [query, searchType]);

  // Load purchase history and credit history when a customer is selected
  useEffect(() => {
    if (!selectedId) {
      setHistory([]);
      setCreditHistory([]);
      setHistoryError("");
      return;
    }

    let cancelled = false;

    async function loadDetails() {
      setHistoryLoading(true);
      setCreditLoading(true);
      setHistoryError("");
      try {
        const [historyData, creditData] = await Promise.all([
          getCustomerHistory(selectedId),
          getOutstandingCredits(),
        ]);
        if (!cancelled) {
          setHistory(historyData);
          // Filter credits for the selected customer
          setCreditHistory(
            creditData.filter(
              (entry) => Number(entry.customerId) === Number(selectedId),
            ),
          );
        }
      } catch (error) {
        if (!cancelled) {
          setHistory([]);
          setCreditHistory([]);
          setHistoryError(
            error?.message || "Unable to load customer details.",
          );
        }
      } finally {
        if (!cancelled) {
          setHistoryLoading(false);
          setCreditLoading(false);
        }
      }
    }

    loadDetails();

    return () => {
      cancelled = true;
    };
  }, [selectedId]);

  const results = searchResults ?? allCustomers;

  const selectedCustomer = useMemo(
    () =>
      [...allCustomers, ...(searchResults || [])].find(
        (customer) => Number(customer.id) === Number(selectedId),
      ),
    [allCustomers, searchResults, selectedId],
  );

  function handleSelectCustomer(id) {
    setSelectedId((current) =>
      Number(current) === Number(id) ? null : id,
    );
  }

  const historyRows = history.map((entry) => [
    entry.invoiceNumber || `INV-${entry.id}`,
    entry.date || "—",
    entry.type || "Purchase",
    entry.item || "—",
    formatCurrency(entry.amount),
    entry.status || entry.paymentStatus || "—",
  ]);

  const creditRows = creditHistory.map((entry) => [
    entry.invoiceNumber || `INV-${entry.id}`,
    entry.date || "—",
    formatCurrency(entry.grandTotal),
    formatCurrency(entry.paidAmount),
    formatCurrency(entry.remainingAmount),
    entry.dueDate || "—",
    entry.isOverdue ? "⚠ Overdue" : entry.paymentStatus || "Credit",
  ]);

  const rows = results.map((customer) => [
    customer.id,
    customer.fullName || "—",
    customer.phone || "—",
    customer.email || "—",
    customer.vehicle?.registrationNumber || "—",
    formatVehicle(customer),
    formatCurrency(customer.totalSpend),
    customer.creditBalance > 0 ? formatCurrency(customer.creditBalance) : "—",
    customer.lastVisit || "—",
    <button
      key={`actions-${customer.id}`}
      type="button"
      className={`row-button ${Number(selectedId) === Number(customer.id) ? "row-button-active" : ""}`}
      onClick={() => handleSelectCustomer(customer.id)}
    >
      {Number(selectedId) === Number(customer.id) ? "Hide Details" : "View Details"}
    </button>,
  ]);

  return (
    <>
      <section className="page-header">
        <p className="eyebrow-text">Customers</p>
        <h1>Customer Search</h1>
        <p className="muted-text">
          Search customers by name, phone, ID, or vehicle number. View purchase
          history, credit history, and vehicle details.
        </p>
      </section>

      {location.state?.message && (
        <section className="sync-banner">
          <p>{location.state.message}</p>
        </section>
      )}

      <article className="surface-card section-card">
        <div className="section-head section-head-tight">
          <h2>Search Filters</h2>
        </div>
        <div className="form-grid form-grid-four">
          <label className="field-wrap">
            Search By
            <select
              className="field-input"
              value={searchType}
              onChange={(event) => setSearchType(event.target.value)}
            >
              {searchTypes.map((type) => (
                <option key={type.key} value={type.key}>
                  {type.label}
                </option>
              ))}
            </select>
          </label>
          <label className="field-wrap field-wrap-wide">
            Search Query
            <input
              className="field-input"
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={
                searchType === "name"
                  ? "Enter customer name..."
                  : searchType === "phone"
                    ? "Enter phone number..."
                    : searchType === "id"
                      ? "Enter customer ID..."
                      : "Enter vehicle number..."
              }
            />
          </label>
        </div>

        <p
          className="muted-text"
          style={{ padding: "0.5rem 0", fontSize: "0.84rem" }}
        >
          {isSearching
            ? "Searching..."
            : `Showing ${results.length} of ${allCustomers.length} customers`}
          {!query.trim() ? "" : ` for "${query.trim()}"`}
        </p>
      </article>

      {loadError && (
        <section className="sync-banner sync-banner-warn">
          <p>{loadError}</p>
        </section>
      )}

      {isLoading ? (
        <article className="surface-card section-card">
          <p className="muted-text">Loading customers...</p>
        </article>
      ) : results.length === 0 ? (
        <article className="surface-card section-card">
          <p className="muted-text">
            {query.trim()
              ? "No customers match your search."
              : "No customers found in the system."}
          </p>
        </article>
      ) : (
        <DataTable
          title="Search Results"
          columns={[
            "ID",
            "Name",
            "Phone",
            "Email",
            "Vehicle No.",
            "Vehicle",
            "Total Spend",
            "Credit",
            "Last Visit",
            "Actions",
          ]}
          rows={rows}
        />
      )}

      {/* Customer Detail Panels — shown when a customer row is selected */}
      {selectedCustomer && (
        <>
          {historyError && (
            <section className="sync-banner sync-banner-warn">
              <p>{historyError}</p>
            </section>
          )}

          <div className="customer-detail-grid">
            <article className="surface-card section-card">
              <div className="section-head section-head-tight">
                <h2>Customer Profile</h2>
              </div>
              <div className="detail-list">
                <div className="detail-row">
                  <span className="detail-label">Full Name</span>
                  <span>{displayValue(selectedCustomer.fullName)}</span>
                </div>
                <div className="detail-row">
                  <span className="detail-label">Email</span>
                  <span>{displayValue(selectedCustomer.email)}</span>
                </div>
                <div className="detail-row">
                  <span className="detail-label">Phone</span>
                  <span>{displayValue(selectedCustomer.phone)}</span>
                </div>
                <div className="detail-row">
                  <span className="detail-label">Address</span>
                  <span>{displayValue(selectedCustomer.address)}</span>
                </div>
                <div className="detail-row">
                  <span className="detail-label">Registered</span>
                  <span>{displayValue(selectedCustomer.registeredDate)}</span>
                </div>
                <div className="detail-row">
                  <span className="detail-label">Last Visit</span>
                  <span>{displayValue(selectedCustomer.lastVisit)}</span>
                </div>
                <div className="detail-row">
                  <span className="detail-label">Total Spend</span>
                  <span style={{ fontWeight: 600 }}>
                    {formatCurrency(selectedCustomer.totalSpend)}
                  </span>
                </div>
                {selectedCustomer.creditBalance > 0 && (
                  <div className="detail-row detail-row-warn">
                    <span className="detail-label">Credit Balance</span>
                    <span style={{ fontWeight: 600, color: "#b42318" }}>
                      {formatCurrency(selectedCustomer.creditBalance)}
                    </span>
                  </div>
                )}
              </div>
            </article>

            <CustomerVehiclesPanel
              vehicles={
                selectedCustomer.vehicles?.length
                  ? selectedCustomer.vehicles
                  : selectedCustomer.vehicle?.registrationNumber ||
                      selectedCustomer.vehicle?.make ||
                      selectedCustomer.vehicle?.model
                    ? [selectedCustomer.vehicle]
                    : []
              }
            />
          </div>

          {historyLoading ? (
            <article className="surface-card section-card">
              <p className="muted-text">Loading purchase history...</p>
            </article>
          ) : history.length === 0 ? (
            <article className="surface-card section-card">
              <p className="muted-text">
                No purchase history recorded for this customer yet.
              </p>
            </article>
          ) : (
            <DataTable
              title="Purchase History"
              columns={["Invoice #", "Date", "Type", "Items", "Amount", "Status"]}
              rows={historyRows}
            />
          )}

          {creditLoading ? (
            <article className="surface-card section-card">
              <p className="muted-text">Loading credit history...</p>
            </article>
          ) : creditHistory.length === 0 ? (
            <article className="surface-card section-card">
              <p className="muted-text">
                No outstanding credit records for this customer.
              </p>
            </article>
          ) : (
            <DataTable
              title="Credit History"
              columns={[
                "Invoice #",
                "Date",
                "Total",
                "Paid",
                "Remaining",
                "Due Date",
                "Status",
              ]}
              rows={creditRows}
            />
          )}
        </>
      )}
    </>
  );
}

export default CustomerHistory;
