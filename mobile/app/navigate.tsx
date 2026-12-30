import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, Vibration, View } from 'react-native';
import * as Location from 'expo-location';
import { useRouter } from 'expo-router';
import { BrandColors, Elevation, Radii, Spacing, Typography } from '../constants/theme';
import { useNavigationState } from '../context/NavigationContext';
import { api } from '../services/api';
import { speakSafetyAlert } from '../services/alerts';
import { getUpcomingHazardAlongRoute, haversineMeters } from '../services/routeProgress';
import { MapLibreView } from '../components/MapLibreView';

export default function ActiveNavigationScreen() {
  const router = useRouter();
  const {
    voiceEnabled,
    plannedRoutes,
    selectedRouteIndex,
    origin,
    destination,
    activeJourneyId,
    setActiveJourneyId,
    hazardLeadMeters,
  } = useNavigationState();

  const route = plannedRoutes[selectedRouteIndex];
  const [coords, setCoords] = useState({
    lat: origin?.lat ?? 12.6841,
    lon: origin?.lon ?? 79.9836,
  });
  const [heading, setHeading] = useState<number | null>(0);
  const [dismissedIds, setDismissedIds] = useState<Record<number, boolean>>({});
  const announcedIds = useRef<Record<number, boolean>>({});
  const watchRef = useRef<Location.LocationSubscription | null>(null);

  useEffect(() => {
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

  const hazards = (route?.matched_hazards || []).filter(
    (h: any) => !dismissedIds[h.id] && h.verification_status === 'verified'
  );

  const upcomingHazard = getUpcomingHazardAlongRoute(
    coords.lat,
    coords.lon,
    route?.geometry?.coordinates || [],
    hazards,
    hazardLeadMeters
  );

  useEffect(() => {
    if (!upcomingHazard || announcedIds.current[upcomingHazard.id]) return;
    announcedIds.current[upcomingHazard.id] = true;
    Vibration.vibrate(250);
    speakSafetyAlert(
      `hazard_${upcomingHazard.id}`,
      `${upcomingHazard.category.replace('_', ' ')} ahead in ${upcomingHazard.distance_m} metres.`,
      voiceEnabled
    );
  }, [upcomingHazard, voiceEnabled]);

  const nextStep = route?.steps?.[0];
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
      const d = haversineMeters(coords.lat, coords.lon, ay + t * dy, ax + t * dx);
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
    const remKm = Math.min(totalKm, Math.max(0.1, Number((remM / 1000).toFixed(1))));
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
        routeGeoJson={route?.geometry}
        segmentsGeoJson={route?.matched_segments_geojson}
        hazards={hazards}
      />

      <View style={[styles.topTurnCard, Elevation.floating]}>
        <Text style={styles.turnDist}>{nextStep ? `${nextStep.distance_m} m` : 'On route'}</Text>
        <Text style={styles.turnInstr}>
          {nextStep ? nextStep.instruction : 'Follow SafeRoute corridor'}
        </Text>
      </View>

      <View style={styles.legendPills}>
        <View style={styles.pill}><Text style={[styles.pillTxt, { color: '#1D63D6' }]}>● Clear</Text></View>
        <View style={styles.pill}><Text style={[styles.pillTxt, { color: '#E59500' }]}>● Slow</Text></View>
        <View style={styles.pill}><Text style={[styles.pillTxt, { color: '#C62828' }]}>● Heavy</Text></View>
      </View>

      {upcomingHazard && (
        <View style={[styles.hazardCard, Elevation.floating]}>
          <View style={styles.hazardBanner}>
            <Text style={styles.bannerLeft}>HAZARD AHEAD</Text>
            <Text style={styles.bannerRight}>Verified</Text>
          </View>
          <View style={styles.hazardBody}>
            <View style={styles.hazardTop}>
              <View>
                <Text style={styles.hazardCat}>{upcomingHazard.category.replace('_', ' ')}</Text>
                <Text style={styles.hazardMeta}>{upcomingHazard.severity || 'Medium'} severity</Text>
              </View>
              <Text style={styles.hazardDist}>{upcomingHazard.distance_m} m</Text>
            </View>
            <View style={styles.btnRow}>
              <TouchableOpacity
                style={styles.stillBtn}
                onPress={() => {
                  api.confirmReport(upcomingHazard.id).catch(() => {});
                  setDismissedIds((p) => ({ ...p, [upcomingHazard.id]: true }));
                }}
              >
                <Text style={styles.stillTxt}>Still there</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.notBtn}
                onPress={() => {
                  api.dismissReport(upcomingHazard.id).catch(() => {});
                  setDismissedIds((p) => ({ ...p, [upcomingHazard.id]: true }));
                }}
              >
                <Text style={styles.notTxt}>Not there</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      )}

      <View style={[styles.bottomBar, Elevation.floating]}>
        <View>
          <Text style={styles.etaBig}>
            {remainingMetrics ? `${remainingMetrics.min} min` : 'Active'}
          </Text>
          <Text style={styles.etaSub}>
            {remainingMetrics ? `${remainingMetrics.km} km` : 'Route'}
          </Text>
        </View>
        <TouchableOpacity style={styles.endBtn} onPress={handleEnd}>
          <Text style={styles.endTxt}>End</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: BrandColors.background },
  topTurnCard: {
    position: 'absolute',
    top: 46,
    left: Spacing.md,
    right: Spacing.md,
    backgroundColor: '#102026',
    borderRadius: Radii.md,
    padding: Spacing.md,
  },
  turnDist: { color: '#FFFFFF', fontSize: 26, fontWeight: '800', ...Typography.tabular },
  turnInstr: { color: '#CBD5E1', fontSize: 14, marginTop: 2 },
  legendPills: {
    position: 'absolute',
    top: 138,
    left: Spacing.md,
    flexDirection: 'row',
    gap: 8,
  },
  pill: {
    backgroundColor: BrandColors.surfaceElevated,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radii.pill,
  },
  pillTxt: { fontSize: 11, fontWeight: '700' },
  hazardCard: {
    position: 'absolute',
    bottom: 104,
    left: Spacing.md,
    right: Spacing.md,
    backgroundColor: BrandColors.surfaceElevated,
    borderRadius: Radii.md,
    overflow: 'hidden',
  },
  hazardBanner: {
    backgroundColor: BrandColors.accent,
    paddingHorizontal: Spacing.md,
    paddingVertical: 8,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  bannerLeft: { fontSize: 11, fontWeight: '800', color: BrandColors.ink },
  bannerRight: { fontSize: 11, fontWeight: '700', color: BrandColors.ink },
  hazardBody: { padding: Spacing.md },
  hazardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  hazardCat: { fontSize: 18, fontWeight: '800', color: BrandColors.ink, textTransform: 'capitalize' },
  hazardMeta: { fontSize: 13, color: BrandColors.secondary, marginTop: 2 },
  hazardDist: { fontSize: 24, fontWeight: '800', color: BrandColors.ink, ...Typography.tabular },
  btnRow: { flexDirection: 'row', gap: 10, marginTop: 14 },
  stillBtn: {
    flex: 1,
    minHeight: 48,
    backgroundColor: BrandColors.primary,
    borderRadius: Radii.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  stillTxt: { color: '#FFFFFF', fontWeight: '700', fontSize: 14 },
  notBtn: {
    flex: 1,
    minHeight: 48,
    backgroundColor: BrandColors.surface,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: BrandColors.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  notTxt: { color: BrandColors.ink, fontWeight: '700', fontSize: 14 },
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: BrandColors.surfaceElevated,
    borderTopLeftRadius: Radii.lg,
    borderTopRightRadius: Radii.lg,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  etaBig: { fontSize: 22, fontWeight: '800', color: BrandColors.primary, ...Typography.tabular },
  etaSub: { fontSize: 13, color: BrandColors.secondary, ...Typography.tabular },
  endBtn: {
    backgroundColor: BrandColors.danger,
    paddingHorizontal: 26,
    minHeight: 48,
    borderRadius: Radii.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  endTxt: { color: '#FFFFFF', fontWeight: '800', fontSize: 15 },
});
