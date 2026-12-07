// Shared client/server constants for GO PARCEL.

export function sessionCookieName(slug: string): string {
  return `app_session_${slug}`;
}

export const USER_ROLES = ["user", "admin"] as const;
export type UserRole = (typeof USER_ROLES)[number];

export const PARCEL_STATUSES = [
  "pending",
  "accepted",
  "picked_up",
  "in_transit",
  "delivered",
  "cancelled",
] as const;
export type ParcelStatus = (typeof PARCEL_STATUSES)[number];

export const PARCEL_STATUS_LABEL: Record<ParcelStatus, string> = {
  pending: "Awaiting traveller",
  accepted: "Traveller assigned",
  picked_up: "Picked up",
  in_transit: "In transit",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

export const JOURNEY_STATUSES = ["active", "full", "completed", "cancelled"] as const;
export type JourneyStatus = (typeof JOURNEY_STATUSES)[number];

export const REQUEST_STATUSES = ["pending", "accepted", "rejected", "withdrawn"] as const;
export type RequestStatus = (typeof REQUEST_STATUSES)[number];

/** Parcel categories. `prohibited` ones are refused at creation. */
export const PARCEL_CATEGORIES = [
  { id: "documents", label: "Documents", icon: "FileText" },
  { id: "electronics", label: "Electronics", icon: "Smartphone" },
  { id: "clothing", label: "Clothing", icon: "Shirt" },
  { id: "food", label: "Packaged food", icon: "Cookie" },
  { id: "medicine", label: "Medicine", icon: "Pill" },
  { id: "books", label: "Books & stationery", icon: "BookOpen" },
  { id: "gifts", label: "Gifts", icon: "Gift" },
  { id: "household", label: "Household items", icon: "Home" },
  { id: "spare_parts", label: "Spare parts", icon: "Wrench" },
  { id: "other", label: "Other", icon: "Package" },
] as const;

export const PROHIBITED_CATEGORIES = [
  "Cash, jewellery or bullion",
  "Firearms, ammunition or explosives",
  "Narcotics, drugs or contraband",
  "Live animals or plants",
  "Hazardous, flammable or corrosive chemicals",
  "Human remains or biological samples",
  "Counterfeit goods or stolen property",
  "Any item illegal under Indian law",
] as const;

export const REPORT_REASONS = [
  "No-show or non-delivery",
  "Damaged or tampered parcel",
  "Prohibited item",
  "Abusive behaviour",
  "Fake profile or details",
  "Payment dispute",
  "Other",
] as const;

export const VEHICLES = ["Train", "Bus", "Flight", "Car", "Bike", "Truck", "Walking"] as const;
