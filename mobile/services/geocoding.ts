export interface GeocodingResult {
  label: string;
  lat: number;
  lon: number;
}

export async function searchDestination(query: string): Promise<GeocodingResult[]> {
  const trimmed = query.trim();
  if (!trimmed) {
    throw new Error('Please enter a destination.');
  }

  const url = `https://photon.komoot.io/api/?q=${encodeURIComponent(trimmed)}&lat=12.68&lon=79.99&limit=5`;
  const res = await fetch(url, {
    headers: { 'User-Agent': 'SafeRouteAI-Mobile/1.0' },
  });
  if (!res.ok) {
    throw new Error(`Geocoding service unavailable (${res.status})`);
  }
  const data = await res.json();
  const features = data.features || [];
  return features.map((f: any) => {
    const props = f.properties || {};
    const parts = [props.name, props.city || props.town || props.village, props.state].filter(Boolean);
    return {
      label: parts.join(', ') || trimmed,
      lon: f.geometry.coordinates[0],
      lat: f.geometry.coordinates[1],
    };
  });
}
