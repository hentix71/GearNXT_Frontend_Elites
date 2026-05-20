export const FUEL_TYPES = ["Petrol", "Diesel", "Hybrid", "Electric", "LPG", "Other"];

export const VEHICLE_FORM_EMPTY = {
  model: "",
  brand: "",
  licensePlate: "",
  color: "",
  fuelType: "",
  manufacturingYear: "",
  vin: "",
  notes: "",
};

export function vehicleToForm(vehicle) {
  return {
    model: vehicle.model || "",
    brand: vehicle.brand || vehicle.make || "",
    licensePlate: vehicle.licensePlate || "",
    color: vehicle.color || "",
    fuelType: vehicle.fuelType || "",
    manufacturingYear: vehicle.manufacturingYear || vehicle.year || "",
    vin: vehicle.vin || "",
    notes: vehicle.notes || "",
  };
}

export function formToVehiclePayload(form) {
  return {
    model: form.model.trim(),
    brand: form.brand.trim(),
    licensePlate: form.licensePlate.trim().toUpperCase(),
    color: form.color.trim(),
    fuelType: form.fuelType.trim(),
    manufacturingYear: Number(form.manufacturingYear || 0) || undefined,
    vin: form.vin.trim(),
    notes: form.notes.trim(),
  };
}
