import { FUEL_TYPES } from "../../constants/vehicleForm";

export default function VehicleFormFields({ form, onChange, idPrefix = "vehicle" }) {
  return (
    <>
      <label className="field-wrap">
        Vehicle model
        <input
          id={`${idPrefix}-model`}
          className="field-input"
          value={form.model}
          onChange={(e) => onChange("model", e.target.value)}
          placeholder="e.g. Corolla, Swift"
          required
        />
      </label>
      <label className="field-wrap">
        Brand / make
        <input
          id={`${idPrefix}-brand`}
          className="field-input"
          value={form.brand}
          onChange={(e) => onChange("brand", e.target.value)}
          placeholder="e.g. Toyota, Suzuki"
        />
      </label>
      <label className="field-wrap">
        License plate
        <input
          id={`${idPrefix}-plate`}
          className="field-input"
          value={form.licensePlate}
          onChange={(e) => onChange("licensePlate", e.target.value.toUpperCase())}
          placeholder="e.g. BA 1 PA 1234"
          required
        />
      </label>
      <label className="field-wrap">
        Year
        <input
          id={`${idPrefix}-year`}
          className="field-input"
          type="number"
          min="1980"
          max="2099"
          value={form.manufacturingYear}
          onChange={(e) => onChange("manufacturingYear", e.target.value)}
          placeholder="e.g. 2019"
        />
      </label>
      <label className="field-wrap">
        Color
        <input
          id={`${idPrefix}-color`}
          className="field-input"
          value={form.color}
          onChange={(e) => onChange("color", e.target.value)}
          placeholder="e.g. White"
        />
      </label>
      <label className="field-wrap">
        Fuel type
        <select
          id={`${idPrefix}-fuel`}
          className="field-input"
          value={form.fuelType}
          onChange={(e) => onChange("fuelType", e.target.value)}
        >
          <option value="">Select fuel type…</option>
          {FUEL_TYPES.map((fuel) => (
            <option key={fuel} value={fuel}>
              {fuel}
            </option>
          ))}
        </select>
      </label>
      <label className="field-wrap field-wrap-wide">
        VIN / chassis number (optional)
        <input
          id={`${idPrefix}-vin`}
          className="field-input"
          value={form.vin}
          onChange={(e) => onChange("vin", e.target.value)}
          placeholder="Helps us match exact parts"
        />
      </label>
      <label className="field-wrap field-wrap-wide">
        Notes (optional)
        <textarea
          id={`${idPrefix}-notes`}
          className="field-input field-textarea"
          rows={2}
          value={form.notes}
          onChange={(e) => onChange("notes", e.target.value)}
          placeholder="Trim, engine size, modifications, etc."
        />
      </label>
    </>
  );
}
