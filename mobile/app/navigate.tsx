import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, Vibration, View } from 'react-native';
import * as Location from 'expo-location';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BrandColors, Fonts, Typography } from '../constants/theme';
import { useNavigationState } from '../context/NavigationContext';
import { api } from '../services/api';
import { speakSafetyAlert } from '../services/alerts';
import { getUpcomingHazardAlongRoute, haversineMeters } from '../services/routeProgress';
import { MapLibreView } from '../components/MapLibreView';

export default function ActiveNavigationScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const {
    voiceEnabled,
    plannedRoutes,
    trafficContext,
    selectedRouteIndex,
    origin,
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
  const [simulating, setSimulating] = useState(false);
  const [dismissedIds, setDismissedIds] = useState<Record<number, boolean>>({});
  const announcedIds = useRef<Record<number, boolean>>({});
  const watchRef = useRef<Location.LocationSubscription | null>(null);
  const simulatingRef = useRef(false);
  simulatingRef.current = simulating;

  useEffect(() => {
    if (!simulating) return;
    const poly: number[][] = route?.geometry?.coordinates || [];
    if (poly.length < 2) return;
    let idx = 0;
    const timer = setInterval(() => {
      idx = Math.min(idx + 2, poly.length - 1);
      setCoords({ lat: poly[idx][1], lon: poly[idx][0] });
      if (idx >= poly.length - 1) setSimulating(false);
    }, 1200);
    return () => clearInterval(timer);
  }, [simulating, route]);

  useEffect(() => {
    let mounted = true;
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') return;
      watchRef.current = await Location.watchPositionAsync(
        { accuracy: Location.Accuracy.High, distanceInterval: 15, timeInterval: 3000 },
        (loc) => {
          if (!mounted || simulatingRef.current) return;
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

  const mapHazards = (route?.matched_hazards || []).filter(
    (h: any) =>
      !dismissedIds[h.id] &&
      (h.verification_status === 'verified' || h.verification_status === 'pending')
  );
  const verifiedHazards = mapHazards.filter((h: any) => h.verification_status === 'verified');

  const upcomingHazard = getUpcomingHazardAlongRoute(
    coords.lat,
    coords.lon,
    route?.geometry?.coordinates || [],
    verifiedHazards,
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

  let progressFraction = 0;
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
    let routeM = 0;
    for (let i = 0; i < poly.length - 1; i++) {
      routeM += haversineMeters(poly[i][1], poly[i][0], poly[i + 1][1], poly[i + 1][0]);
    }
    if (routeM > 0) progressFraction = Math.max(0, Math.min(1, 1 - remM / routeM));
    const remKm = Math.min(totalKm, Math.max(0.1, Number((remM / 1000).toFixed(1))));
    const remMin = Math.max(1, Math.round((remKm / totalKm) * totalMin));
    return { km: remKm, min: remMin };
  })();

  // Each step's manoeuvre is at its start, so show the first one still ahead.
  const nextStep = (() => {
    const steps: any[] = route?.steps || [];
    if (steps.length === 0) return null;
    const stepsTotalM = steps.reduce((sum, st) => sum + Number(st.distance_m || 0), 0);
    const travelledM = progressFraction * stepsTotalM;
    let startM = 0;
    for (let i = 0; i < steps.length; i++) {
      if (i > 0 && startM > travelledM + 15) {
        return { instruction: steps[i].instruction, distance_m: Math.round(startM - travelledM) };
      }
      startM += Number(steps[i].distance_m || 0);
    }
    return {
      instruction: 'Arrive at destination',
      distance_m: Math.max(0, Math.round(stepsTotalM - travelledM)),
    };
  })();

  const handleEnd = async () => {
    if (activeJourneyId) {
      await api.endJourney(activeJourneyId).catch(() => { });
      setActiveJourneyId(null);
    }
    router.back();
  };

  return (
    <View style={styles.container}>
      <View style={styles.topTurn}>
        <View style={styles.turnLeft}>
          <Text style={styles.turnDist}>{nextStep ? `${nextStep.distance_m} M` : '--'}</Text>
        </View>
        <View style={styles.turnRight}>
          <Text style={styles.turnLabel}>NEXT TURN</Text>
          <Text style={styles.turnInstr}>
            {nextStep ? nextStep.instruction : 'Follow SafeRoute corridor'}
          </Text>
        </View>
      </View>

      <View style={styles.mapWrap}>
        <MapLibreView
          centerLat={coords.lat}
          centerLon={coords.lon}
          heading={heading}
          isNavigating
          routeGeoJson={route?.geometry}
          segmentsGeoJson={route?.matched_segments_geojson}
          trafficGeoJson={trafficContext?.traffic_geojson}
          hazards={mapHazards}
        />
      </View>

      {upcomingHazard && (
        <View style={styles.hazardBox}>
          <View style={styles.hazardHeader}>
            <Text style={styles.hazardHeaderTxt}>HAZARD AHEAD</Text>
            <Text style={styles.hazardHeaderTxt}>VERIFIED</Text>
          </View>
          <View style={styles.hazardMain}>
            <View style={{ flex: 1 }}>
              <Text style={styles.hazardCat}>{upcomingHazard.category.replace('_', ' ').toUpperCase()}</Text>
              <Text style={styles.hazardMeta}>{(upcomingHazard.severity || 'MEDIUM').toUpperCase()} SEVERITY</Text>
            </View>
            <View style={styles.hazardDistBox}>
              <Text style={styles.hazardDist}>{upcomingHazard.distance_m} M</Text>
            </View>
          </View>
          <View style={styles.btnRow}>
            <TouchableOpacity
              style={styles.stillBtn}
              onPress={() => {
                if (!simulating) api.confirmReport(upcomingHazard.id).catch(() => { });
                setDismissedIds((p) => ({ ...p, [upcomingHazard.id]: true }));
              }}
            >
              <Text style={styles.btnTxt}>Still there</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.notBtn}
              onPress={() => {
                if (!simulating) api.dismissReport(upcomingHazard.id).catch(() => { });
                setDismissedIds((p) => ({ ...p, [upcomingHazard.id]: true }));
              }}
            >
              <Text style={styles.btnTxt}>Not there</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      <View style={[styles.bottomBar, { paddingBottom: Math.max(insets.bottom, 12) }]}>
        <View style={{ flex: 1, paddingRight: 8 }}>
          <Text style={styles.etaBig}>
            {remainingMetrics ? `${remainingMetrics.min} MIN` : 'ACTIVE'}
          </Text>
          <Text style={styles.etaSub}>
            {remainingMetrics ? `${remainingMetrics.km} KM` : 'ROUTE'} •{' '}
            {simulating
              ? 'SIMULATION'
              : route?.traffic_aware
                ? 'LIVE TRAFFIC'
                : 'ESTIMATE WITHOUT TRAFFIC'}
          </Text>
          {verifiedHazards.length === 0 && (
            <Text style={styles.etaSub}>NO VERIFIED HAZARDS ON THIS ROUTE</Text>
          )}
        </View>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <TouchableOpacity
            style={styles.endBtn}
            onPress={() => setSimulating((s) => !s)}
          >
            <Text style={styles.endTxt}>{simulating ? 'Stop sim' : 'Simulate'}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.endBtn} onPress={handleEnd}>
            <Text style={styles.endTxt}>End trip</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: BrandColors.background, paddingTop: 40 },
  topTurn: {
    flexDirection: 'row',
    borderTopWidth: 1.5,
    borderBottomWidth: 1.5,
    borderColor: BrandColors.ink,
    backgroundColor: BrandColors.background,
  },
  turnLeft: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRightWidth: 1.5,
    borderColor: BrandColors.ink,
    justifyContent: 'center',
  },
  turnDist: { fontFamily: Fonts.display, fontSize: 34, color: BrandColors.ink, ...Typography.tabular },
  turnRight: { flex: 1, paddingHorizontal: 14, paddingVertical: 12, justifyContent: 'center' },
  turnLabel: { fontFamily: Fonts.mono, fontSize: 10, color: BrandColors.ink },
  turnInstr: { fontFamily: Fonts.bodyBold, fontSize: 15, color: BrandColors.ink, marginTop: 2 },
  mapWrap: { flex: 1 },
  hazardBox: {
    borderTopWidth: 1.5,
    borderBottomWidth: 1.5,
    borderColor: BrandColors.ink,
    backgroundColor: BrandColors.background,
  },
  hazardHeader: {
    backgroundColor: BrandColors.primary,
    paddingHorizontal: 16,
    paddingVertical: 6,
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderBottomWidth: 1.5,
    borderColor: BrandColors.ink,
  },
  hazardHeaderTxt: { fontFamily: Fonts.mono, fontSize: 11, color: BrandColors.ink },
  hazardMain: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12 },
  hazardCat: { fontFamily: Fonts.display, fontSize: 24, color: BrandColors.ink },
  hazardMeta: { fontFamily: Fonts.mono, fontSize: 11, color: BrandColors.ink, marginTop: 2 },
  hazardDistBox: { borderLeftWidth: 1.5, borderColor: BrandColors.ink, paddingLeft: 16 },
  hazardDist: { fontFamily: Fonts.display, fontSize: 32, color: BrandColors.primary, ...Typography.tabular },
  btnRow: { flexDirection: 'row', borderTopWidth: 1.5, borderColor: BrandColors.ink },
  stillBtn: {
    flex: 1,
    minHeight: 48,
    backgroundColor: BrandColors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    borderRightWidth: 1.5,
    borderColor: BrandColors.ink,
  },
  notBtn: {
    flex: 1,
    minHeight: 48,
    backgroundColor: BrandColors.accent,
    justifyContent: 'center',
    alignItems: 'center',
  },
  btnTxt: { fontFamily: Fonts.bodyBold, fontSize: 14, color: BrandColors.ink },
  bottomBar: {
    borderTopWidth: 1.5,
    borderColor: BrandColors.ink,
    backgroundColor: BrandColors.background,
    paddingHorizontal: 16,
    paddingVertical: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  etaBig: { fontFamily: Fonts.display, fontSize: 26, color: BrandColors.ink, ...Typography.tabular },
  etaSub: { fontFamily: Fonts.mono, fontSize: 11, color: BrandColors.ink, ...Typography.tabular },
  endBtn: {
    minHeight: 48,
    paddingHorizontal: 12,
    borderWidth: 1.5,
    borderColor: BrandColors.ink,
    justifyContent: 'center',
    alignItems: 'center',
  },
  endTxt: { fontFamily: Fonts.bodyBold, fontSize: 14, color: BrandColors.ink },
});