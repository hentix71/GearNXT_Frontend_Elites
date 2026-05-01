import { useEffect, useId, useRef, useState } from "react";

function formatCustomerLabel(customer) {
  const name = customer.fullName || "Customer";
  const phone = customer.phone || "";
  return phone ? `${name} — ${phone}` : name;
}

function tokenizeQuery(query) {
  return query
    .trim()
    .toLowerCase()
    .split(/\s*(?:—|-|,|\|)\s*|\s+/)
    .map((part) => part.trim())
    .filter(Boolean);
}

function customerMatchesTokens(customer, tokens) {
  if (!tokens.length) {
    return true;
  }

  const name = (customer.fullName || "").toLowerCase();
  const phone = String(customer.phone || "");
  const plate = (customer.vehicle?.registrationNumber || "").toLowerCase();
  const email = (customer.email || "").toLowerCase();
  const id = String(customer.id);

  return tokens.every(
    (token) =>
      name.includes(token) ||
      phone.includes(token) ||
      plate.includes(token) ||
      email.includes(token) ||
      id.includes(token),
  );
}

function filterCustomers(customers, query) {
  if (!customers.length) {
    return [];
  }

  const trimmed = query.trim();
  if (!trimmed) {
    return customers.slice(0, 8);
  }

  const tokens = tokenizeQuery(trimmed);
  return customers.filter((customer) => customerMatchesTokens(customer, tokens)).slice(0, 8);
}

export default function CustomerAutocomplete({
  customers,
  selectedId,
  onSelect,
  disabled = false,
  placeholder = "Search or select customer...",
}) {
  const inputId = useId();
  const rootRef = useRef(null);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [suggestions, setSuggestions] = useState([]);

  useEffect(() => {
    if (open) {
      return;
    }
    const selected = customers.find(
      (customer) => Number(customer.id) === Number(selectedId),
    );
    if (selected) {
      setQuery(formatCustomerLabel(selected));
    } else if (!selectedId) {
      setQuery("");
    }
  }, [customers, selectedId, open]);

  function openList(nextQuery, preferAllOnEmpty = false) {
    let list = filterCustomers(customers, nextQuery);
    if (preferAllOnEmpty && list.length === 0 && customers.length > 0) {
      list = customers.slice(0, 8);
    }
    setSuggestions(list);
    setOpen(true);
  }

  function handleInput(value) {
    setQuery(value);
    openList(value);
    if (!value.trim()) {
      onSelect("");
    }
  }

  function handleFocus() {
    openList(query, true);
  }

  function handleClick() {
    if (!disabled) {
      openList(query, true);
    }
  }

  function handleBlur(event) {
    const nextTarget = event.relatedTarget;
    if (nextTarget && rootRef.current?.contains(nextTarget)) {
      return;
    }
    window.setTimeout(() => setOpen(false), 200);
  }

  function pickCustomer(customer) {
    onSelect(customer);
    setQuery(formatCustomerLabel(customer));
    setSuggestions([]);
    setOpen(false);
  }

  const showEmptyHint =
    open && customers.length === 0 && !disabled;
  const showNoMatches =
    open && customers.length > 0 && suggestions.length === 0 && query.trim();

  return (
    <div ref={rootRef} className="field-wrap field-wrap-autocomplete">
      <label htmlFor={inputId}>Customer</label>
      <input
        id={inputId}
        className="field-input"
        value={query}
        onChange={(event) => handleInput(event.target.value)}
        onFocus={handleFocus}
        onClick={handleClick}
        onBlur={handleBlur}
        placeholder={placeholder}
        autoComplete="off"
        disabled={disabled}
        role="combobox"
        aria-expanded={open}
        aria-autocomplete="list"
        aria-controls={`${inputId}-listbox`}
      />
      {open && (suggestions.length > 0 || showEmptyHint || showNoMatches) && (
        <div
          id={`${inputId}-listbox`}
          className="suggestions-list suggestions-list-floating suggestions-list-customer"
          role="listbox"
          onMouseDown={(event) => event.preventDefault()}
        >
          {suggestions.map((customer) => (
            <button
              key={customer.id}
              type="button"
              className="suggestion-item"
              role="option"
              aria-selected={Number(customer.id) === Number(selectedId)}
              onMouseDown={(event) => {
                event.preventDefault();
                pickCustomer(customer);
              }}
            >
              <span className="suggestion-title">
                {customer.fullName || `Customer #${customer.id}`}
              </span>
              <span className="suggestion-subtitle">
                {customer.phone || "No phone"}
                {customer.vehicle?.registrationNumber
                  ? ` · ${customer.vehicle.registrationNumber}`
                  : ""}
              </span>
            </button>
          ))}
          {showEmptyHint && (
            <p className="suggestion-empty">No customers in the system yet.</p>
          )}
          {showNoMatches && (
            <p className="suggestion-empty">No customers match your search.</p>
          )}
        </div>
      )}
    </div>
  );
}
