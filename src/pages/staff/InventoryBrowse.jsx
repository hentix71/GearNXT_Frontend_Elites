import { useCallback, useEffect, useMemo, useState } from "react";
import DataTable from "../../components/DataTable";
import KpiCard from "../../components/KpiCard";
import { getParts } from "../../services/partService";

function formatCurrency(value) {
  return `NPR ${Number(value || 0).toLocaleString("en-US")}`;
}

function isLowStock(part) {
  return part.status !== "Inactive" && part.currentStock <= part.reorderLevel;
}

export default function InventoryBrowse() {
  const [parts, setParts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [stockFilter, setStockFilter] = useState("All");

  const loadParts = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      const data = await getParts();
      setParts(data);
    } catch (error) {
      setParts([]);
      setLoadError(
        error?.message ||
          "Unable to load inventory. Please try again later.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadParts();
  }, [loadParts]);

  const lowStockCount = useMemo(
    () => parts.filter(isLowStock).length,
    [parts],
  );

  const activeCount = useMemo(
    () => parts.filter((part) => part.status === "Active").length,
    [parts],
  );

  const filteredParts = useMemo(() => {
    return parts.filter((part) => {
      const query = searchQuery.trim().toLowerCase();
      const matchesQuery = !query || String(part.name || "").toLowerCase().includes(query);

      const matchesStock =
        stockFilter === "All" || (stockFilter === "Low" && isLowStock(part));

      return matchesQuery && matchesStock;
    });
  }, [parts, searchQuery, stockFilter]);

  const tableRows = useMemo(
    () =>
      filteredParts.map((part) => [
        part.partNumber || "—",
        part.name || "—",
        part.category || "—",
        part.vendor || "—",
        isLowStock(part) ? `${part.currentStock} (Low)` : String(part.currentStock),
        String(part.reorderLevel),
        formatCurrency(part.sellingPrice),
        isLowStock(part) ? "Low Stock" : part.status || "—",
      ]),
    [filteredParts],
  );

  return (
    <>
      <section className="page-header">
        <p className="eyebrow-text">Staff · Inventory</p>
        <h1>Inventory Browse</h1>
        <p className="muted-text">
          View parts catalog and stock levels. Inventory changes are managed by
          administrators.
        </p>
      </section>

      {loadError && (
        <section className="sync-banner sync-banner-warn">
          <p>{loadError}</p>
        </section>
      )}

      <section className="kpi-grid">
        <KpiCard title="Total Parts" value={String(parts.length)} hint="In catalog" />
        <KpiCard title="Active Parts" value={String(activeCount)} hint="Available for sale" />
        <KpiCard
          title="Low Stock"
          value={String(lowStockCount)}
          hint="At or below reorder level"
        />
      </section>

      <article className="surface-card section-card">
        <div className="section-head section-head-row credit-section-head">
          <h2>Parts Catalog</h2>
          <div className="credit-toolbar">
            <input
              type="search"
              className="app-input"
              placeholder="Search parts by name…"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              aria-label="Search parts"
            />
            <select
              className="app-input"
              value={stockFilter}
              onChange={(event) => setStockFilter(event.target.value)}
              aria-label="Filter by stock"
            >
              <option value="All">All Stock</option>
              <option value="Low">Low Stock</option>
            </select>
          </div>
        </div>

        {loading ? (
          <p className="muted-text credit-empty-state">Loading inventory…</p>
        ) : filteredParts.length === 0 ? (
          <p className="muted-text credit-empty-state">No parts match your filters.</p>
        ) : (
          <DataTable
            title="Parts Catalog"
            columns={[
              "Part #",
              "Name",
              "Category",
              "Vendor",
              "Stock",
              "Reorder At",
              "Price",
              "Status",
            ]}
            rows={tableRows}
          />
        )}
      </article>

    </>
  );
}
