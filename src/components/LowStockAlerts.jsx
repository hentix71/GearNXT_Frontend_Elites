import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getLowStockParts } from "../services/partService";

function formatCurrency(value) {
  return `NPR ${Number(value || 0).toLocaleString("en-US")}`;
}

export default function LowStockAlerts({ parts: partsProp, skipFetch = false }) {
  const navigate = useNavigate();
  const [alerts, setAlerts] = useState(partsProp || []);
  const [loading, setLoading] = useState(!skipFetch);
  const [error, setError] = useState("");

  useEffect(() => {
    if (skipFetch && Array.isArray(partsProp)) {
      setAlerts(partsProp);
      setLoading(false);
      return;
    }
    loadAlerts();
  }, [skipFetch, partsProp]);

  async function loadAlerts() {
    try {
      setLoading(true);
      setError("");
      const parts = await getLowStockParts();
      setAlerts(parts);
    } catch (err) {
      setError(err.message || "Failed to load alerts");
    } finally {
      setLoading(false);
    }
  }

  function handleOrderClick(part) {
    navigate("/admin/invoices", {
      state: {
        purchaseOrder: {
          vendor: part.vendor,
          part: part.name,
          partNumber: part.partNumber,
          vendorId: part.vendorId,
          partId: part.id,
        },
      },
    });
  }

  if (loading) {
    return (
      <section className="section-card">
        <div className="section-header">
          <h2>Low Stock Alerts</h2>
        </div>
        <p className="muted-text" style={{ textAlign: "center", padding: "2rem" }}>
          Loading alerts...
        </p>
      </section>
    );
  }

  if (error) {
    return (
      <section className="section-card">
        <div className="section-header">
          <h2>Low Stock Alerts</h2>
        </div>
        <div className="alert alert-error">
          <p>{error}</p>
          <button className="app-button-secondary" onClick={loadAlerts}>
            Retry
          </button>
        </div>
      </section>
    );
  }

  if (alerts.length === 0) {
    return (
      <section className="section-card">
        <div className="section-header">
          <h2>Low Stock Alerts</h2>
        </div>
        <p className="muted-text" style={{ textAlign: "center", padding: "2rem" }}>
          No items below reorder level.
        </p>
      </section>
    );
  }

  return (
    <section className="section-card">
      <div className="section-header">
        <h2>Low Stock Alerts</h2>
        <button className="app-button-secondary" onClick={loadAlerts}>
          Refresh
        </button>
      </div>

      <div style={{ display: "grid", gap: "1rem" }}>
        {alerts.map((part) => (
          <div key={part.id} className="alert-card">
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "0.5rem" }}>
              <h3 style={{ margin: 0, fontSize: "1rem" }}>{part.name}</h3>
              <span className="badge badge-pending">ALERT</span>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem", marginBottom: "1rem" }}>
              <div>
                <p className="muted-text" style={{ marginBottom: "0.25rem" }}>Current Stock</p>
                <p style={{ margin: 0, fontWeight: 600, fontSize: "1.125rem" }}>{part.currentStock}</p>
              </div>
              <div>
                <p className="muted-text" style={{ marginBottom: "0.25rem" }}>Reorder Level</p>
                <p style={{ margin: 0, fontWeight: 600, fontSize: "1.125rem" }}>{part.reorderLevel}</p>
              </div>
            </div>

            <div style={{ marginBottom: "1rem" }}>
              <p className="muted-text" style={{ marginBottom: "0.25rem" }}>Vendor</p>
              <p style={{ margin: 0 }}>{part.vendor}</p>
            </div>

            <div style={{ display: "flex", gap: "0.5rem" }}>
              <button 
                className="app-button app-button-small"
                onClick={() => handleOrderClick(part)}
              >
                Order Now
              </button>
              <p className="muted-text" style={{ margin: 0, fontSize: "0.875rem", alignSelf: "center" }}>
                Cost: {formatCurrency(part.costPrice)} each
              </p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
