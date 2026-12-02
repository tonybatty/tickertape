import type { City, Place, Region } from "./types.js";

// The City_List: plain data, one city a line. Chosen for spread, not size. London is first and is the
// place on a first visit. Names are plain ASCII so every one prints in the body font.
// Fields: id, name, country, lat, lon, time zone, region.

const row = (id: string, name: string, country: string, lat: number, lon: number, timeZone: string, region: Region): City => ({
  id,
  name,
  country,
  lat,
  lon,
  timeZone,
  region,
});

export const CITIES: readonly City[] = [
  row("london", "London", "United Kingdom", 51.51, -0.13, "Europe/London", "Europe"),
  row("edinburgh", "Edinburgh", "United Kingdom", 55.95, -3.19, "Europe/London", "Europe"),
  row("dublin", "Dublin", "Ireland", 53.35, -6.26, "Europe/Dublin", "Europe"),
  row("paris", "Paris", "France", 48.86, 2.35, "Europe/Paris", "Europe"),
  row("madrid", "Madrid", "Spain", 40.42, -3.7, "Europe/Madrid", "Europe"),
  row("lisbon", "Lisbon", "Portugal", 38.72, -9.14, "Europe/Lisbon", "Europe"),
  row("ponta-delgada", "Ponta Delgada", "Portugal", 37.74, -25.67, "Atlantic/Azores", "Europe"),
  row("rome", "Rome", "Italy", 41.9, 12.5, "Europe/Rome", "Europe"),
  row("berlin", "Berlin", "Germany", 52.52, 13.4, "Europe/Berlin", "Europe"),
  row("amsterdam", "Amsterdam", "Netherlands", 52.37, 4.9, "Europe/Amsterdam", "Europe"),
  row("brussels", "Brussels", "Belgium", 50.85, 4.35, "Europe/Brussels", "Europe"),
  row("zurich", "Zurich", "Switzerland", 47.37, 8.54, "Europe/Zurich", "Europe"),
  row("vienna", "Vienna", "Austria", 48.21, 16.37, "Europe/Vienna", "Europe"),
  row("prague", "Prague", "Czechia", 50.08, 14.44, "Europe/Prague", "Europe"),
  row("warsaw", "Warsaw", "Poland", 52.23, 21.01, "Europe/Warsaw", "Europe"),
  row("stockholm", "Stockholm", "Sweden", 59.33, 18.07, "Europe/Stockholm", "Europe"),
  row("oslo", "Oslo", "Norway", 59.91, 10.75, "Europe/Oslo", "Europe"),
  row("tromso", "Tromso", "Norway", 69.65, 18.96, "Europe/Oslo", "Europe"),
  row("helsinki", "Helsinki", "Finland", 60.17, 24.94, "Europe/Helsinki", "Europe"),
  row("copenhagen", "Copenhagen", "Denmark", 55.68, 12.57, "Europe/Copenhagen", "Europe"),
  row("reykjavik", "Reykjavik", "Iceland", 64.15, -21.94, "Atlantic/Reykjavik", "Europe"),
  row("athens", "Athens", "Greece", 37.98, 23.73, "Europe/Athens", "Europe"),
  row("istanbul", "Istanbul", "Turkey", 41.01, 28.98, "Europe/Istanbul", "Europe"),
  row("moscow", "Moscow", "Russia", 55.76, 37.62, "Europe/Moscow", "Europe"),
  row("new-york", "New York", "United States", 40.71, -74.01, "America/New_York", "North America"),
  row("boston", "Boston", "United States", 42.36, -71.06, "America/New_York", "North America"),
  row("miami", "Miami", "United States", 25.76, -80.19, "America/New_York", "North America"),
  row("chicago", "Chicago", "United States", 41.88, -87.63, "America/Chicago", "North America"),
  row("denver", "Denver", "United States", 39.74, -104.99, "America/Denver", "North America"),
  row("phoenix", "Phoenix", "United States", 33.45, -112.07, "America/Phoenix", "North America"),
  row("los-angeles", "Los Angeles", "United States", 34.05, -118.24, "America/Los_Angeles", "North America"),
  row("san-francisco", "San Francisco", "United States", 37.77, -122.42, "America/Los_Angeles", "North America"),
  row("seattle", "Seattle", "United States", 47.61, -122.33, "America/Los_Angeles", "North America"),
  row("anchorage", "Anchorage", "United States", 61.22, -149.9, "America/Anchorage", "North America"),
  row("honolulu", "Honolulu", "United States", 21.31, -157.86, "Pacific/Honolulu", "North America"),
  row("toronto", "Toronto", "Canada", 43.65, -79.38, "America/Toronto", "North America"),
  row("montreal", "Montreal", "Canada", 45.5, -73.57, "America/Toronto", "North America"),
  row("halifax", "Halifax", "Canada", 44.65, -63.58, "America/Halifax", "North America"),
  row("vancouver", "Vancouver", "Canada", 49.28, -123.12, "America/Vancouver", "North America"),
  row("mexico-city", "Mexico City", "Mexico", 19.43, -99.13, "America/Mexico_City", "North America"),
  row("havana", "Havana", "Cuba", 23.11, -82.37, "America/Havana", "North America"),
  row("panama-city", "Panama City", "Panama", 8.98, -79.52, "America/Panama", "North America"),
  row("sao-paulo", "Sao Paulo", "Brazil", -23.55, -46.63, "America/Sao_Paulo", "South America"),
  row("rio-de-janeiro", "Rio de Janeiro", "Brazil", -22.91, -43.17, "America/Sao_Paulo", "South America"),
  row("buenos-aires", "Buenos Aires", "Argentina", -34.6, -58.38, "America/Argentina/Buenos_Aires", "South America"),
  row("montevideo", "Montevideo", "Uruguay", -34.9, -56.16, "America/Montevideo", "South America"),
  row("santiago", "Santiago", "Chile", -33.45, -70.67, "America/Santiago", "South America"),
  row("lima", "Lima", "Peru", -12.05, -77.04, "America/Lima", "South America"),
  row("bogota", "Bogota", "Colombia", 4.71, -74.07, "America/Bogota", "South America"),
  row("caracas", "Caracas", "Venezuela", 10.48, -66.9, "America/Caracas", "South America"),
  row("quito", "Quito", "Ecuador", -0.18, -78.47, "America/Guayaquil", "South America"),
  row("cairo", "Cairo", "Egypt", 30.04, 31.24, "Africa/Cairo", "Africa"),
  row("casablanca", "Casablanca", "Morocco", 33.57, -7.59, "Africa/Casablanca", "Africa"),
  row("algiers", "Algiers", "Algeria", 36.75, 3.06, "Africa/Algiers", "Africa"),
  row("tunis", "Tunis", "Tunisia", 36.81, 10.18, "Africa/Tunis", "Africa"),
  row("dakar", "Dakar", "Senegal", 14.72, -17.47, "Africa/Dakar", "Africa"),
  row("praia", "Praia", "Cape Verde", 14.93, -23.51, "Atlantic/Cape_Verde", "Africa"),
  row("accra", "Accra", "Ghana", 5.6, -0.19, "Africa/Accra", "Africa"),
  row("lagos", "Lagos", "Nigeria", 6.52, 3.38, "Africa/Lagos", "Africa"),
  row("kinshasa", "Kinshasa", "DR Congo", -4.44, 15.27, "Africa/Kinshasa", "Africa"),
  row("addis-ababa", "Addis Ababa", "Ethiopia", 9.03, 38.74, "Africa/Addis_Ababa", "Africa"),
  row("nairobi", "Nairobi", "Kenya", -1.29, 36.82, "Africa/Nairobi", "Africa"),
  row("johannesburg", "Johannesburg", "South Africa", -26.2, 28.05, "Africa/Johannesburg", "Africa"),
  row("cape-town", "Cape Town", "South Africa", -33.92, 18.42, "Africa/Johannesburg", "Africa"),
  row("tel-aviv", "Tel Aviv", "Israel", 32.09, 34.78, "Asia/Jerusalem", "Asia"),
  row("riyadh", "Riyadh", "Saudi Arabia", 24.71, 46.68, "Asia/Riyadh", "Asia"),
  row("tehran", "Tehran", "Iran", 35.69, 51.39, "Asia/Tehran", "Asia"),
  row("dubai", "Dubai", "United Arab Emirates", 25.2, 55.27, "Asia/Dubai", "Asia"),
  row("karachi", "Karachi", "Pakistan", 24.86, 67.01, "Asia/Karachi", "Asia"),
  row("tashkent", "Tashkent", "Uzbekistan", 41.3, 69.24, "Asia/Tashkent", "Asia"),
  row("delhi", "Delhi", "India", 28.61, 77.21, "Asia/Kolkata", "Asia"),
  row("mumbai", "Mumbai", "India", 19.08, 72.88, "Asia/Kolkata", "Asia"),
  row("colombo", "Colombo", "Sri Lanka", 6.93, 79.86, "Asia/Colombo", "Asia"),
  row("kathmandu", "Kathmandu", "Nepal", 27.72, 85.32, "Asia/Kathmandu", "Asia"),
  row("dhaka", "Dhaka", "Bangladesh", 23.81, 90.41, "Asia/Dhaka", "Asia"),
  row("almaty", "Almaty", "Kazakhstan", 43.24, 76.89, "Asia/Almaty", "Asia"),
  row("bangkok", "Bangkok", "Thailand", 13.76, 100.5, "Asia/Bangkok", "Asia"),
  row("ho-chi-minh-city", "Ho Chi Minh City", "Vietnam", 10.82, 106.63, "Asia/Ho_Chi_Minh", "Asia"),
  row("jakarta", "Jakarta", "Indonesia", -6.21, 106.85, "Asia/Jakarta", "Asia"),
  row("singapore", "Singapore", "Singapore", 1.35, 103.82, "Asia/Singapore", "Asia"),
  row("kuala-lumpur", "Kuala Lumpur", "Malaysia", 3.14, 101.69, "Asia/Kuala_Lumpur", "Asia"),
  row("manila", "Manila", "Philippines", 14.6, 120.98, "Asia/Manila", "Asia"),
  row("hong-kong", "Hong Kong", "China", 22.32, 114.17, "Asia/Hong_Kong", "Asia"),
  row("beijing", "Beijing", "China", 39.9, 116.41, "Asia/Shanghai", "Asia"),
  row("shanghai", "Shanghai", "China", 31.23, 121.47, "Asia/Shanghai", "Asia"),
  row("taipei", "Taipei", "Taiwan", 25.03, 121.57, "Asia/Taipei", "Asia"),
  row("ulaanbaatar", "Ulaanbaatar", "Mongolia", 47.89, 106.91, "Asia/Ulaanbaatar", "Asia"),
  row("seoul", "Seoul", "South Korea", 37.57, 126.98, "Asia/Seoul", "Asia"),
  row("tokyo", "Tokyo", "Japan", 35.68, 139.69, "Asia/Tokyo", "Asia"),
  row("perth", "Perth", "Australia", -31.95, 115.86, "Australia/Perth", "Oceania"),
  row("darwin", "Darwin", "Australia", -12.46, 130.84, "Australia/Darwin", "Oceania"),
  row("brisbane", "Brisbane", "Australia", -27.47, 153.03, "Australia/Brisbane", "Oceania"),
  row("sydney", "Sydney", "Australia", -33.87, 151.21, "Australia/Sydney", "Oceania"),
  row("melbourne", "Melbourne", "Australia", -37.81, 144.96, "Australia/Melbourne", "Oceania"),
  row("port-moresby", "Port Moresby", "Papua New Guinea", -9.44, 147.18, "Pacific/Port_Moresby", "Oceania"),
  row("noumea", "Noumea", "New Caledonia", -22.28, 166.46, "Pacific/Noumea", "Oceania"),
  row("suva", "Suva", "Fiji", -18.14, 178.44, "Pacific/Fiji", "Oceania"),
  row("auckland", "Auckland", "New Zealand", -36.85, 174.76, "Pacific/Auckland", "Oceania"),
  row("pago-pago", "Pago Pago", "American Samoa", -14.28, -170.7, "Pacific/Pago_Pago", "Oceania"),
];

export function cityById(id: string): City | undefined {
  return CITIES.find((city) => city.id === id);
}

const RADIANS = Math.PI / 180;

/** Great-circle distance in kilometres. */
export function haversineKm(aLat: number, aLon: number, bLat: number, bLon: number): number {
  const dLat = (bLat - aLat) * RADIANS;
  const dLon = (bLon - aLon) * RADIANS;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(aLat * RADIANS) * Math.cos(bLat * RADIANS) * Math.sin(dLon / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** The nearest listed city. A tie goes to the city earlier in the list. */
export function nearestCity(lat: number, lon: number): City {
  let best = CITIES[0]!;
  let bestKm = Infinity;
  for (const city of CITIES) {
    const km = haversineKm(lat, lon, city.lat, city.lon);
    if (km < bestKm) {
      best = city;
      bestKm = km;
    }
  }
  return best;
}

export const DEFAULT_PLACE: Place = CITIES[0]!;
