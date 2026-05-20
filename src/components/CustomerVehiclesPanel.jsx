import { useState } from "react";

const COLLAPSED_PREVIEW_COUNT = 2;

function displayValue(value) {
  return value && String(value).trim() ? value : "—";
}

function vehicleTitle(vehicle, index) {
  const label = [vehicle.make, vehicle.model].filter(Boolean).join(" ").trim();
  if (label) {
    return vehicle.year ? `${label} (${vehicle.year})` : label;
  }
  return `Vehicle ${index + 1}`;
}

function VehicleDetails({ vehicle }) {
  return (
    <div className="detail-list customer-vehicle-details">
      <div className="detail-row">
        <span className="detail-label">Make</span>
        <span>{displayValue(vehicle.make)}</span>
      </div>
      <div className="detail-row">
        <span className="detail-label">Model</span>
        <span>{displayValue(vehicle.model)}</span>
      </div>
      <div className="detail-row">
        <span className="detail-label">Year</span>
        <span>{vehicle.year ? vehicle.year : "—"}</span>
      </div>
      <div className="detail-row">
        <span className="detail-label">Registration No.</span>
        <span style={{ fontWeight: 600 }}>
          {displayValue(vehicle.registrationNumber)}
        </span>
      </div>
      <div className="detail-row">
        <span className="detail-label">VIN</span>
        <span style={{ fontFamily: "monospace", fontSize: "0.85rem" }}>
          {displayValue(vehicle.vin)}
        </span>
      </div>
      {vehicle.color ? (
        <div className="detail-row">
          <span className="detail-label">Color</span>
          <span>{displayValue(vehicle.color)}</span>
        </div>
      ) : null}
      {vehicle.fuelType ? (
        <div className="detail-row">
          <span className="detail-label">Fuel Type</span>
          <span>{displayValue(vehicle.fuelType)}</span>
        </div>
      ) : null}
    </div>
  );
}

function VehicleAccordionItem({ vehicle, index, defaultOpen }) {
  return (
    <details className="customer-vehicle-accordion" open={defaultOpen}>
      <summary className="customer-vehicle-accordion-summary">
        <span className="customer-vehicle-accordion-title">
          {vehicleTitle(vehicle, index)}
        </span>
        <span className="customer-vehicle-accordion-meta">
          {displayValue(vehicle.registrationNumber)}
        </span>
      </summary>
      <VehicleDetails vehicle={vehicle} />
    </details>
  );
}

export default function CustomerVehiclesPanel({ vehicles = [] }) {
  const list = Array.isArray(vehicles) ? vehicles : [];
  const [showAll, setShowAll] = useState(false);

  const visibleList =
    showAll || list.length <= COLLAPSED_PREVIEW_COUNT
      ? list
      : list.slice(0, COLLAPSED_PREVIEW_COUNT);

  const hiddenCount = list.length - visibleList.length;
  const useScroll = visibleList.length > 3;

  return (
    <article className="surface-card section-card">
      <div className="section-head section-head-tight">
        <h2>
          Vehicle Information
          {list.length > 1 ? ` (${list.length})` : ""}
        </h2>
        {useScroll && (
          <p className="muted-text customer-vehicles-hint">
            Expand a vehicle for full details. Scroll to see more.
          </p>
        )}
      </div>

      {list.length === 0 ? (
        <p className="muted-text customer-vehicles-empty">No vehicles on file.</p>
      ) : list.length === 1 ? (
        <div className="customer-vehicle-block">
          <p className="customer-vehicle-block-title">{vehicleTitle(list[0], 0)}</p>
          <VehicleDetails vehicle={list[0]} />
        </div>
      ) : (
        <>
          <div
            className={
              useScroll
                ? "customer-vehicles-list customer-vehicles-list-scroll"
                : "customer-vehicles-list"
            }
          >
            {visibleList.map((vehicle, index) => (
              <VehicleAccordionItem
                key={vehicle.id ?? `vehicle-${index}`}
                vehicle={vehicle}
                index={index}
                defaultOpen={index === 0 && list.length <= 3}
              />
            ))}
          </div>

          {hiddenCount > 0 && (
            <button
              type="button"
              className="customer-vehicles-toggle"
              onClick={() => setShowAll(true)}
            >
              Show {hiddenCount} more vehicle{hiddenCount === 1 ? "" : "s"}
            </button>
          )}

          {showAll && list.length > COLLAPSED_PREVIEW_COUNT && (
            <button
              type="button"
              className="customer-vehicles-toggle"
              onClick={() => setShowAll(false)}
            >
              Show fewer
            </button>
          )}
        </>
      )}
    </article>
  );
}
