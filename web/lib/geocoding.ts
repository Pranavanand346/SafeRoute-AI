export interface GeocodingResult {
  label: string;
  lat: number;
  lon: number;
}

export async function searchPlace(query: string): Promise<GeocodingResult[]> {
  const trimmed = query.trim();
  if (!trimmed) return [];
  const url = `https://photon.komoot.io/api/?q=${encodeURIComponent(trimmed)}&lat=12.68&lon=79.99&limit=5`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Geocoding failed (${res.status})`);
  const data = await res.json();
  return (data.features || []).map((f: any) => {
    const p = f.properties || {};
    const parts = [p.name, p.city || p.town || p.village, p.state].filter(Boolean);
    return {
      label: parts.join(", ") || trimmed,
      lon: f.geometry.coordinates[0],
      lat: f.geometry.coordinates[1],
    };
  });
}
