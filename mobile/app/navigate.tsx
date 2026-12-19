import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import * as Location from 'expo-location';
import { useRouter } from 'expo-router';
import { BrandColors, Card3DShadow, Radii, Spacing } from '../constants/theme';
import { useNavigationState } from '../context/NavigationContext';
import { api } from '../services/api';
import { speakSafetyAlert } from '../services/alerts';
import { MapLibreView } from '../components/MapLibreView';

function haversineMeters(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export default function ActiveNavigationScreen() {
  const router = useRouter();
  const {
    vehicle,
    voiceEnabled,
    setVoiceEnabled,
    plannedRoutes,
    selectedRouteIndex,
    origin,
    destination,
    activeJourneyId,
    setActiveJourneyId,
  } = useNavigationState();

  const route = plannedRoutes[selectedRouteIndex];
  const [coords, setCoords] = useState({
    lat: origin?.lat ?? 12.6841,
    lon: origin?.lon ?? 79.9836,
  });
  const [heading, setHeading] = useState<number | null>(0);
  const [northUp, setNorthUp] = useState(false);
  const [recenterTrigger, setRecenterTrigger] = useState(0);
  const [selectedHazard, setSelectedHazard] = useState<any | null>(null);
  const watchRef = useRef<Location.LocationSubscription | null>(null);

  useEffect(() => {
    speakSafetyAlert(
      'nav_start',
      `Starting SafeRoute navigation for ${vehicle.replace('_', ' ')}. Drive cautiously.`,
      voiceEnabled
    );
    let mounted = true;
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') return;
      watchRef.current = await Location.watchPositionAsync(
        { accuracy: Location.Accuracy.High, distanceInterval: 15, timeInterval: 3000 },
        (loc) => {
          if (!mounted) return;
          setCoords({ lat: loc.coords.latitude, lon: loc.coords.longitude });
          if (loc.coords.heading !== null && loc.coords.heading >= 0) {
            setHeading(loc.coords.heading);
          }
        }
      );
    })();
    return () => {
      mounted = false;
      watchRef.current?.remove();
    };
  }, []);

  const hazards = route?.matched_hazards || [];
  const upcomingHazard = (() => {
    if (!hazards.length) return null;
    let best: any = null;
    let bestDist = Infinity;
    for (const h of hazards) {
      const d = haversineMeters(coords.lat, coords.lon, h.latitude, h.longitude);
      if (d < bestDist) {
        bestDist = d;
        best = { ...h, distance_m: Math.round(d) };
      }
    }
    return best;
  })();

  useEffect(() => {
    if (!upcomingHazard || upcomingHazard.distance_m > 300) return;
    const st = upcomingHazard.verification_status || 'pending';
    const label = upcomingHazard.category.replace('_', ' ');
    const msg =
      st === 'verified'
        ? `Verified ${label} ahead in ${upcomingHazard.distance_m} metres.`
        : `Reported ${label} ahead in ${upcomingHazard.distance_m} metres.`;
    speakSafetyAlert(`hazard_${upcomingHazard.id || label}`, msg, voiceEnabled);
  }, [upcomingHazard, voiceEnabled]);

  const nextStep = route?.steps?.[0];
  // Project GPS onto nearest point on OSRM polyline segment for smooth remaining distance & ETA
  const remainingMetrics = (() => {
    if (!route) return null;
    const totalKm = Number(route.distance_km || 0);
    const totalMin = Number(route.duration_min || 0);
    const poly: number[][] = route?.geometry?.coordinates || [];
    if (poly.length < 2 || totalKm <= 0) return { km: totalKm, min: totalMin };

    let bestSegIdx = 0;
    let bestT = 0;
    let minD = Infinity;
    for (let i = 0; i < poly.length - 1; i++) {
      const ax = poly[i][0], ay = poly[i][1];
      const bx = poly[i + 1][0], by = poly[i + 1][1];
      const dx = bx - ax, dy = by - ay;
      const lenSq = dx * dx + dy * dy;
      const t = lenSq > 0 ? Math.max(0, Math.min(1, ((coords.lon - ax) * dx + (coords.lat - ay) * dy) / lenSq)) : 0;
      const px = ax + t * dx, py = ay + t * dy;
      const d = haversineMeters(coords.lat, coords.lon, py, px);
      if (d < minD) {
        minD = d;
        bestSegIdx = i;
        bestT = t;
      }
    }
    let remM = haversineMeters(
      poly[bestSegIdx][1] + bestT * (poly[bestSegIdx + 1][1] - poly[bestSegIdx][1]),
      poly[bestSegIdx][0] + bestT * (poly[bestSegIdx + 1][0] - poly[bestSegIdx][0]),
      poly[bestSegIdx + 1][1],
      poly[bestSegIdx + 1][0]
    );
    for (let i = bestSegIdx + 1; i < poly.length - 1; i++) {
      remM += haversineMeters(poly[i][1], poly[i][0], poly[i + 1][1], poly[i + 1][0]);
    }
    const remKm = Math.min(totalKm, Math.max(0.1, Number((remM / 1000).toFixed(2))));
    const remMin = Math.max(1, Math.round((remKm / totalKm) * totalMin));
    return { km: remKm, min: remMin };
  })();

  const handleEnd = async () => {
    if (activeJourneyId) {
      await api.endJourney(activeJourneyId).catch(() => {});
      setActiveJourneyId(null);
    }
    router.back();
  };

  return (
    <View style={styles.container}>
      <MapLibreView
        centerLat={coords.lat}
        centerLon={coords.lon}
        heading={heading}
        isNavigating
        northUp={northUp}
        recenterTrigger={recenterTrigger}
        routeGeoJson={route?.geometry}
        segmentsGeoJson={route?.matched_segments_geojson}
        hazards={hazards}
        onSelectHazard={setSelectedHazard}
      />

      <View style={[styles.topCard, Card3DShadow]}>
        <Text style={styles.stepLabel}>NEXT MANOEUVRE</Text>
        <Text style={styles.stepText}>
          {nextStep ? `${nextStep.instruction} (${nextStep.distance_m} m)` : 'Follow SafeRoute corridor'}
        </Text>
        <View style={styles.legendRow}>
          <Text style={[styles.legendItem, { color: '#48DDEB' }]}>● LOW</Text>
          <Text style={[styles.legendItem, { color: '#F5B942' }]}>● MED</Text>
          <Text style={[styles.legendItem, { color: '#FF5964' }]}>● HIGH</Text>
          <Text style={[styles.legendItem, { color: '#94A3B8' }]}>● UNKNOWN</Text>
        </View>
      </View>

      <View style={styles.mapControls}>
        <TouchableOpacity style={[styles.ctrlBtn, Card3DShadow]} onPress={() => setNorthUp(!northUp)}>
          <Text style={styles.ctrlText}>{northUp ? 'N-UP' : '3D'}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.ctrlBtn, Card3DShadow]} onPress={() => setRecenterTrigger((c) => c + 1)}>
          <Text style={styles.ctrlText}>GPS</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.ctrlBtn, Card3DShadow]} onPress={() => setVoiceEnabled(!voiceEnabled)}>
          <Text style={styles.ctrlText}>{voiceEnabled ? 'MUTE' : 'UNMUTE'}</Text>
        </TouchableOpacity>
      </View>

      {selectedHazard && (
        <View style={[styles.hazardPopup, Card3DShadow]}>
          <View style={{ flex: 1 }}>
            <Text style={styles.hazardTitle}>
              {selectedHazard.category.replace('_', ' ').toUpperCase()} ({selectedHazard.verification_status || 'pending'})
            </Text>
            <Text style={styles.hazardDesc}>{selectedHazard.description || 'Community hazard report'}</Text>
          </View>
          <TouchableOpacity onPress={() => setSelectedHazard(null)}>
            <Text style={styles.closeText}>✕</Text>
          </TouchableOpacity>
        </View>
      )}

      <View style={[styles.bottomPanel, Card3DShadow]}>
        <View style={styles.upcomingBox}>
          <Text style={styles.upcomingLabel}>UPCOMING ROAD WARNING</Text>
          <Text style={styles.upcomingText}>
            {upcomingHazard
              ? `${upcomingHazard.category.replace('_', ' ')} (${upcomingHazard.verification_status || 'pending'}) — ${upcomingHazard.distance_m} m ahead`
              : 'No reported hazards on matched sections'}
          </Text>
        </View>

        <View style={styles.bottomRow}>
          <View>
            <Text style={styles.etaText}>
              {remainingMetrics ? `${remainingMetrics.km} km • ${remainingMetrics.min} min` : 'Active'}
            </Text>
            <Text style={styles.vehText}>{vehicle.replace('_', ' ').toUpperCase()}</Text>
          </View>
          <TouchableOpacity style={styles.endBtn} onPress={handleEnd}>
            <Text style={styles.endText}>End</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: BrandColors.midnightTeal },
  topCard: {
    position: 'absolute',
    top: 46,
    left: 16,
    right: 72,
    backgroundColor: 'rgba(7, 30, 36, 0.94)',
    padding: 14,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: BrandColors.borderGlow,
  },
  stepLabel: { color: BrandColors.electricLime, fontSize: 10, fontWeight: '900', letterSpacing: 1 },
  stepText: { color: BrandColors.textLight, fontSize: 15, fontWeight: '800', marginTop: 4 },
  legendRow: { flexDirection: 'row', gap: 10, marginTop: 8 },
  legendItem: { fontSize: 9, fontWeight: '800' },
  mapControls: { position: 'absolute', top: 46, right: 16, gap: 8 },
  ctrlBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(7, 30, 36, 0.94)',
    borderWidth: 1,
    borderColor: BrandColors.borderGlow,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ctrlText: { color: BrandColors.electricLime, fontSize: 10, fontWeight: '900' },
  hazardPopup: {
    position: 'absolute',
    bottom: 185,
    left: 16,
    right: 16,
    backgroundColor: BrandColors.surfaceCard,
    padding: 12,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: BrandColors.borderGlow,
    flexDirection: 'row',
    alignItems: 'center',
  },
  hazardTitle: { color: BrandColors.electricLime, fontSize: 12, fontWeight: '800' },
  hazardDesc: { color: BrandColors.icyBlue, fontSize: 12, marginTop: 2 },
  closeText: { color: BrandColors.textMuted, fontSize: 16, paddingLeft: 12 },
  bottomPanel: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: BrandColors.midnightTeal,
    borderTopLeftRadius: Radii.lg,
    borderTopRightRadius: Radii.lg,
    padding: Spacing.md,
    paddingBottom: 24,
    borderTopWidth: 1,
    borderColor: BrandColors.borderGlow,
  },
  upcomingBox: {
    backgroundColor: BrandColors.surfaceCard,
    padding: 10,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: BrandColors.borderGlow,
    marginBottom: 12,
  },
  upcomingLabel: { fontSize: 10, fontWeight: '800', color: BrandColors.softLavender, letterSpacing: 0.8 },
  upcomingText: { fontSize: 13, fontWeight: '600', color: BrandColors.textLight, marginTop: 3, textTransform: 'capitalize' },
  bottomRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  etaText: { color: BrandColors.textLight, fontSize: 18, fontWeight: '900' },
  vehText: { color: BrandColors.brightCyan, fontSize: 11, fontWeight: '800', marginTop: 2 },
  endBtn: { backgroundColor: '#EF4444', paddingHorizontal: 26, paddingVertical: 12, borderRadius: Radii.pill },
  endText: { color: BrandColors.white, fontWeight: '900', fontSize: 14 },
});
