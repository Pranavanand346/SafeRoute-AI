export function haversineMeters(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function projectOntoPolyline(lat: number, lon: number, poly: number[][]): { segIdx: number; distAlongM: number } {
  let bestIdx = 0;
  let bestDist = Infinity;
  for (let i = 0; i < poly.length; i++) {
    const d = haversineMeters(lat, lon, poly[i][1], poly[i][0]);
    if (d < bestDist) {
      bestDist = d;
      bestIdx = i;
    }
  }
  let distAlongM = 0;
  for (let i = 0; i < bestIdx; i++) {
    distAlongM += haversineMeters(poly[i][1], poly[i][0], poly[i + 1][1], poly[i + 1][0]);
  }
  return { segIdx: bestIdx, distAlongM };
}

/**
 * Returns the nearest verified hazard AHEAD of the user along the route polyline
 * within leadMeters. Passed hazards (behind the user) are never returned.
 */
export function getUpcomingHazardAlongRoute(
  userLat: number,
  userLon: number,
  poly: number[][],
  hazards: any[],
  leadMeters: number
) {
  if (!hazards.length) return null;
  if (poly.length < 2) {
    let best: any = null;
    let bestD = Infinity;
    for (const h of hazards) {
      const d = haversineMeters(userLat, userLon, h.latitude, h.longitude);
      if (d <= leadMeters && d < bestD) {
        bestD = d;
        best = { ...h, distance_m: Math.round(d) };
      }
    }
    return best;
  }

  const userProj = projectOntoPolyline(userLat, userLon, poly);
  let best: any = null;
  let bestAheadM = Infinity;
  for (const h of hazards) {
    const hProj = projectOntoPolyline(h.latitude, h.longitude, poly);
    const aheadM = hProj.distAlongM - userProj.distAlongM;
    if (aheadM >= 0 && aheadM <= leadMeters && aheadM < bestAheadM) {
      bestAheadM = aheadM;
      best = { ...h, distance_m: Math.round(aheadM) };
    }
  }
  return best;
}
