export type Studio = {
  id: string;
  name: string;
  slug: string;
  address: string | null;
  latitude: number | null;
  longitude: number | null;
  radiusMeters: number;
  weekStartDay: number;
  notificationEmail: string | null;
  isActive: boolean;
  createdAt: Date;
};

export type StudioPayload = {
  name: string;
  slug: string;
  address: string | null;
  notificationEmail: string | null;
  latitude: number | null;
  longitude: number | null;
  radiusMeters: number;
  weekStartDay: number;
};

export const WEEKDAYS = [
  { value: 1, label: "Monday" },
  { value: 2, label: "Tuesday" },
  { value: 3, label: "Wednesday" },
  { value: 4, label: "Thursday" },
  { value: 5, label: "Friday" },
  { value: 6, label: "Saturday" },
  { value: 7, label: "Sunday" },
];

export function slugifyStudioName(nameVal: string) {
  return nameVal
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export function sortAndFilterStudios(studios: Studio[], searchQuery: string, sortField: string, sortAsc: boolean) {
  const q = searchQuery.toLowerCase().trim();
  const result = q
    ? studios.filter(
        (s) =>
          s.name.toLowerCase().includes(q) ||
          s.slug.toLowerCase().includes(q) ||
          s.address?.toLowerCase().includes(q)
      )
    : studios;

  return [...result].sort((a, b) => {
    let aVal: string | number = "";
    let bVal: string | number = "";
    if (sortField === "name") { aVal = a.name.toLowerCase(); bVal = b.name.toLowerCase(); }
    else if (sortField === "slug") { aVal = a.slug.toLowerCase(); bVal = b.slug.toLowerCase(); }
    else if (sortField === "address") { aVal = (a.address ?? "").toLowerCase(); bVal = (b.address ?? "").toLowerCase(); }
    else if (sortField === "geofence") {
      aVal = a.latitude !== null && a.longitude !== null ? `${a.latitude},${a.longitude}` : "";
      bVal = b.latitude !== null && b.longitude !== null ? `${b.latitude},${b.longitude}` : "";
    }
    else if (sortField === "radius") { aVal = a.radiusMeters; bVal = b.radiusMeters; }
    else if (sortField === "weekStart") { aVal = a.weekStartDay; bVal = b.weekStartDay; }
    else if (sortField === "isActive") { aVal = a.isActive ? 1 : 0; bVal = b.isActive ? 1 : 0; }
    if (aVal < bVal) return sortAsc ? -1 : 1;
    if (aVal > bVal) return sortAsc ? 1 : -1;
    return 0;
  });
}
