import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  getCustomers,
  searchCustomers,
} from "../../services/customerService";

const searchTypes = [
  { key: "name", label: "Name" },
  { key: "phone", label: "Phone" },
  { key: "id", label: "Customer ID" },
  { key: "vehicle", label: "Vehicle Number" },
];

function fmt(value) {
  return `NPR ${Number(value || 0).toLocaleString("en-US")}`;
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

function CustomerSearch({ refreshKey = 0 }) {
  const [allCustomers, setAllCustomers] = useState([]);
  const [searchResults, setSearchResults] = useState(null);
  const [query, setQuery] = useState("");
  const [searchType, setSearchType] = useState("name");
  const [showDropdown, setShowDropdown] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSearching, setIsSearching] = useState(false);
  const [loadError, setLoadError] = useState("");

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
  }, [loadCustomers, refreshKey]);

  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      setSearchResults(null);
      return undefined;
    }

    let cancelled = false;
    const timer = window.setTimeout(async () => {
      setIsSearching(true);
      try {
        const data = await searchCustomers(trimmed, searchType);
        if (!cancelled) {
          setSearchResults(data);
        }
      } catch (error) {
        if (!cancelled) {
          setSearchResults([]);
          setLoadError(error?.message || "Search failed.");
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

  const results = searchResults ?? allCustomers;

  const suggestions = useMemo(() => {
    if (!showDropdown) {
      return [];
    }
    if (!query.trim()) {
      return allCustomers.slice(0, 6);
    }
    return results.slice(0, 6);
  }, [showDropdown, query, results, allCustomers]);

  function handleSearchFocus() {
    setShowDropdown(true);
  }

  function handleSearchBlur() {
    window.setTimeout(() => setShowDropdown(false), 120);
  }

  function selectCustomer(customer) {
    setQuery(customer.fullName);
    setShowDropdown(false);
  }

  const rows = results.map((customer) => [
    customer.id,
    customer.fullName || "—",
    customer.phone || "—",
    customer.email || "—",
    customer.vehicle?.registrationNumber || "—",
    formatVehicle(customer),
    fmt(customer.totalSpend),
    customer.creditBalance > 0 ? (
      <span key={`cr-${customer.id}`} style={{ color: "#b45309", fontWeight: 550 }}>
        {fmt(customer.creditBalance)}
      </span>
    ) : (
      "—"
    ),
    customer.lastVisit || "—",
    <Link
      key={`vw-${customer.id}`}
      to={`/staff/customer/${customer.id}`}
      state={{ from: "/staff/register" }}
      className="row-button-view-details"
    >
      View Details
    </Link>,
  ]);

  return (
    <>
      <section className="page-header">
        <p className="eyebrow-text">Staff · Search</p>
        <h1>Customer Search</h1>
        <p className="muted-text">
          Search customers by name, phone, ID, or vehicle registration number.
        </p>
        <div className="page-meta-chips">
          <span>{allCustomers.length} total customers</span>
          <span>{results.length} matching records</span>
          <span>Mode: {searchTypes.find((type) => type.key === searchType)?.label}</span>
        </div>
      </section>

      {loadError && (
        <section className="sync-banner sync-banner-warn">
          <p>{loadError}</p>
        </section>
      )}

      <article className="surface-card section-card">
        <div className="section-head section-head-tight">
          <h2>Customer Search</h2>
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
          <div className="field-wrap field-wrap-wide field-wrap-autocomplete">
            <label htmlFor="staff-customer-search-query">Search Query</label>
            <input
              id="staff-customer-search-query"
              className="field-input"
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              onFocus={handleSearchFocus}
              onBlur={handleSearchBlur}
              autoComplete="off"
              placeholder={
                searchType === "name"
                  ? "Search or select customer..."
                  : searchType === "phone"
                    ? "Enter phone number..."
                    : searchType === "id"
                      ? "Enter customer ID..."
                      : "Enter vehicle number..."
              }
            />
            {showDropdown && suggestions.length > 0 && (
              <div className="suggestions-list suggestions-list-floating suggestions-list-customer">
                {suggestions.map((customer) => (
                  <button
                    key={customer.id}
                    type="button"
                    className="suggestion-item"
                    onMouseDown={(event) => {
                      event.preventDefault();
                      selectCustomer(customer);
                    }}
                  >
                    <span className="suggestion-title">{customer.fullName}</span>
                    <span className="suggestion-subtitle">
                      {customer.phone}
                      {customer.vehicle?.registrationNumber
                        ? ` · ${customer.vehicle.registrationNumber}`
                        : ""}
                      {customer.email ? ` · ${customer.email}` : ""}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
        <p
          className="muted-text"
          style={{ padding: "0.8rem 0 0.5rem 0", fontSize: "0.84rem" }}
        >
          {isLoading
            ? "Loading customers..."
            : isSearching
              ? "Searching..."
              : `Showing ${results.length} of ${allCustomers.length} customers`}
          {query.trim() ? ` for “${query.trim()}”` : ""}
        </p>

        {!isLoading && rows.length === 0 ? (
          <section className="panel-state-empty">
            <h3>No matching customers</h3>
            <p className="muted-text">
              {query.trim()
                ? "Try another search value or switch search mode."
                : "No customers found yet."}
            </p>
          </section>
        ) : (
          rows.length > 0 && (
            <div className="table-wrap" role="region" aria-label="Search Results">
              <table>
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Name</th>
                    <th>Phone</th>
                    <th>Email</th>
                    <th>Vehicle No.</th>
                    <th>Vehicle</th>
                    <th>Total Spend</th>
                    <th>Credit</th>
                    <th>Last Visit</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row, rowIndex) => (
                    <tr key={rowIndex}>
                      {row.map((cell, cellIndex) => (
                        <td key={`${rowIndex}-${cellIndex}`}>{cell}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        )}
      </article>
    </>
  );
}

export default CustomerSearch;
