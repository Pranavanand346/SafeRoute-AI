import React, { useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import { WebView } from 'react-native-webview';

interface HazardItem {
  id?: number;
  latitude: number;
  longitude: number;
  category: string;
  severity?: string;
  verification_status?: string;
  status?: string;
  description?: string;
}

interface MapLibreViewProps {
  centerLat: number;
  centerLon: number;
  heading?: number | null;
  isNavigating?: boolean;
  northUp?: boolean;
  recenterTrigger?: number;
  routeGeoJson?: any;
  segmentsGeoJson?: any;
  trafficGeoJson?: any;
  hazards?: HazardItem[];
  onSelectHazard?: (hazard: HazardItem) => void;
}

export function MapLibreView({
  centerLat,
  centerLon,
  heading = 0,
  isNavigating = false,
  northUp = false,
  recenterTrigger = 0,
  routeGeoJson,
  segmentsGeoJson,
  trafficGeoJson,
  hazards = [],
  onSelectHazard,
}: MapLibreViewProps) {
  const webViewRef = useRef<WebView | null>(null);
  const initialHtmlRef = useRef<string | null>(null);

  const styleUrl =
    process.env.EXPO_PUBLIC_MAP_STYLE_URL ||
    'https://tiles.openfreemap.org/styles/liberty';

  if (!initialHtmlRef.current) {
    initialHtmlRef.current = `
<!DOCTYPE html>
<html>
<head>
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <link href="https://unpkg.com/maplibre-gl@4.7.1/dist/maplibre-gl.css" rel="stylesheet" />
  <script src="https://unpkg.com/maplibre-gl@4.7.1/dist/maplibre-gl.js"></script>
  <style>
    body, html, #map { margin: 0; padding: 0; width: 100%; height: 100%; background: #ECE8DF; }
  </style>
</head>
<body>
  <div id="map"></div>
  <div id="legend" style="display:none;position:absolute;left:8px;top:8px;gap:10px;background:#EFEADC;border:1.5px solid #14130F;padding:6px 8px;font:600 11px monospace;color:#14130F">
    <span><b style="color:#1E9E5A">&#9632;</b> Clear</span><span><b style="color:#F5B000">&#9632;</b> Slow</span><span><b style="color:#D92D20">&#9632;</b> Heavy</span><span><b style="color:#2B3A67">&#9632;</b> No data</span>
  </div>
  <script>
    const map = new maplibregl.Map({
      container: 'map',
      style: '${styleUrl}',
      center: [${centerLon}, ${centerLat}],
      zoom: 14,
      pitch: 45,
      bearing: 0
    });

    const userEl = document.createElement('div');
    userEl.style.width = '18px';
    userEl.style.height = '18px';
    userEl.style.borderRadius = '50%';
    userEl.style.background = '#DFFF45';
    userEl.style.border = '3px solid #071E24';
    userEl.style.boxShadow = '0 0 12px rgba(223, 255, 69, 0.8)';

    const userMarker = new maplibregl.Marker({ element: userEl })
      .setLngLat([${centerLon}, ${centerLat}])
      .addTo(map);

    let hazardMarkers = [];
    let originMarker = null;
    let destMarker = null;
    let pendingPayload = null;
    let mapLoaded = false;
    let routeFitted = false;

    map.on('load', function() {
      mapLoaded = true;
      if (pendingPayload) {
        window.updateSafeRouteData(pendingPayload);
      }
    });

    // Colour only the parts of OUR route that a traffic reading runs along.
    function clipTrafficToRoute(route, traffic) {
      const coords = (route && route.coordinates) || [];
      const feats = (traffic && traffic.features) || [];
      if (coords.length < 2 || feats.length === 0) return [];
      const kx = 111320 * Math.cos(coords[0][1] * Math.PI / 180), ky = 110540;
      const xy = c => [c[0] * kx, c[1] * ky];

      const pts = [];
      for (let i = 0; i < coords.length - 1; i++) {
        const a = xy(coords[i]), b = xy(coords[i + 1]);
        const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
        if (len === 0) continue;
        const n = Math.ceil(len / 15);
        const dir = [(b[0] - a[0]) / len, (b[1] - a[1]) / len];
        for (let k = 0; k <= n; k++) {
          const t = k / n;
          pts.push({
            ll: [coords[i][0] + (coords[i + 1][0] - coords[i][0]) * t,
                 coords[i][1] + (coords[i + 1][1] - coords[i][1]) * t],
            p: [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t],
            dir: dir, step: k === 0 ? 0 : len / n
          });
        }
      }

      const rank = { clear: 1, slow: 2, heavy: 3 };
      const level = new Array(pts.length).fill(null);
      feats.forEach(f => {
        const lv = f.properties && f.properties.traffic_level;
        const g = f.geometry;
        if (!rank[lv] || !g) return;
        const lines = g.type === 'MultiLineString' ? g.coordinates : [g.coordinates];
        lines.forEach(line => {
          for (let j = 0; j < line.length - 1; j++) {
            const a = xy(line[j]), b = xy(line[j + 1]);
            const dx = b[0] - a[0], dy = b[1] - a[1];
            const len = Math.hypot(dx, dy);
            if (len === 0) continue;
            pts.forEach((q, i) => {
              if (level[i] && rank[level[i]] >= rank[lv]) return;
              // ignore roads that only cross the route
              if (Math.abs(q.dir[0] * dx / len + q.dir[1] * dy / len) < 0.8) return;
              const t = Math.max(0, Math.min(1, ((q.p[0] - a[0]) * dx + (q.p[1] - a[1]) * dy) / (len * len)));
              if (Math.hypot(q.p[0] - a[0] - t * dx, q.p[1] - a[1] - t * dy) <= 30) level[i] = lv;
            });
          }
        });
      });

      const out = [];
      let run = [], runM = 0, cur = null;
      const flush = () => {
        if (cur && runM >= 80) {
          out.push({ type: 'Feature', properties: { traffic_level: cur },
                     geometry: { type: 'LineString', coordinates: run } });
        }
        run = []; runM = 0;
      };
      pts.forEach((q, i) => {
        if (level[i] !== cur) { flush(); cur = level[i]; }
        if (cur) { if (run.length) runM += q.step; run.push(q.ll); }
      });
      flush();
      return out;
    }

    function showLegend(visible) {
      document.getElementById('legend').style.display = visible ? 'flex' : 'none';
    }

    window.updateSafeRouteData = function(payload) {
      pendingPayload = payload;
      if (!map || !mapLoaded) return;

      if (payload.route) {
        const routeFeature = { type: 'Feature', properties: {}, geometry: payload.route };
        if (map.getSource('route')) {
          map.getSource('route').setData(routeFeature);
          map.setPaintProperty('route-line', 'line-color', '#2B3A67');
        } else {
          map.addSource('route', { type: 'geojson', data: routeFeature });
          map.addLayer({
            id: 'route-casing',
            type: 'line',
            source: 'route',
            layout: { 'line-cap': 'butt', 'line-join': 'miter' },
            paint: { 'line-color': '#14130F', 'line-width': 9 }
          });
          map.addLayer({
            id: 'route-line',
            type: 'line',
            source: 'route',
            layout: { 'line-cap': 'butt', 'line-join': 'miter' },
            paint: { 'line-color': '#2B3A67', 'line-width': 5 }
          });
        }
        const coords = payload.route.coordinates || [];
        if (coords.length >= 2) {
          const first = coords[0];
          const last = coords[coords.length - 1];
          const gps = userMarker.getLngLat();
          const distFromGpsDeg = Math.hypot(first[0] - gps.lng, first[1] - gps.lat);
          console.log('[SafeRoute CoordTrace]', JSON.stringify({
            route_first_lon_lat: first,
            route_last_lon_lat: last,
            live_gps_lon_lat: [gps.lng, gps.lat],
          }));

          if (originMarker) { originMarker.remove(); originMarker = null; }
          if (destMarker) { destMarker.remove(); destMarker = null; }

          // Only show separate Origin pin when route start differs from live GPS (> ~30m)
          if (distFromGpsDeg > 0.0003) {
            originMarker = new maplibregl.Marker({ color: '#38BDF8' }).setLngLat(first).addTo(map);
          }
          destMarker = new maplibregl.Marker({ color: '#F97316' }).setLngLat(last).addTo(map);
          if (!routeFitted) {
            const bounds = coords.reduce(
              (b, c) => b.extend(c),
              new maplibregl.LngLatBounds(first, first)
            );
            map.fitBounds(bounds, { padding: 60, duration: 700 });
            routeFitted = true;
          }
        }
      }

      const onRoute = clipTrafficToRoute(payload.route, payload.traffic);
      const trafficData = { type: 'FeatureCollection', features: onRoute };
      if (map.getSource('traffic')) {
        map.getSource('traffic').setData(trafficData);
      } else {
        map.addSource('traffic', { type: 'geojson', data: trafficData });
        map.addLayer({
          id: 'traffic-line',
          type: 'line',
          source: 'traffic',
          layout: { 'line-cap': 'butt', 'line-join': 'round' },
          paint: {
            'line-width': 6,
            'line-color': [
              'match', ['get', 'traffic_level'],
              'clear', '#1E9E5A',
              'slow', '#F5B000',
              'heavy', '#D92D20',
              '#2B3A67'
            ]
          }
        });
      }
      showLegend(onRoute.length > 0);

      if (payload.segments && payload.segments.features) {
        if (map.getSource('segments')) {
          map.getSource('segments').setData(payload.segments);
        } else {
          map.addSource('segments', { type: 'geojson', data: payload.segments });
          map.addLayer({
            id: 'segments-risk',
            type: 'line',
            source: 'segments',
            paint: {
              'line-width': 15,
              'line-opacity': 0.45,
              'line-color': [
                'match', ['get', 'risk_level'],
                'HIGH', '#FF5964',
                'MEDIUM', '#F5B942',
                'LOW', '#48DDEB',
                '#94A3B8'
              ]
            }
          }, map.getLayer('route-casing') ? 'route-casing' : undefined);
        }
      } else if (map.getSource('segments')) {
        map.getSource('segments').setData({ type: 'FeatureCollection', features: [] });
      }

      hazardMarkers.forEach(m => m.remove());
      hazardMarkers = [];
      (payload.hazards || []).forEach(h => {
        const st = h.verification_status || h.status || 'pending';
        const color = st === 'verified' ? '#FF5964' : '#F5B942';
        const m = new maplibregl.Marker({ color })
          .setLngLat([h.longitude, h.latitude])
          .addTo(map);
        m.getElement().addEventListener('click', () => {
          if (window.ReactNativeWebView) {
            window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'hazard_tap', hazard: h }));
          }
        });
        hazardMarkers.push(m);
      });
    };

    window.updateCamera = function(cam) {
      userMarker.setLngLat([cam.lon, cam.lat]);
      map.easeTo({
        center: [cam.lon, cam.lat],
        zoom: cam.isNavigating ? 16.5 : 13.5,
        pitch: cam.isNavigating && !cam.northUp ? 60 : 0,
        bearing: cam.isNavigating && !cam.northUp ? (cam.heading || 0) : 0,
        duration: 600
      });
    };
  </script>
</body>
</html>`;
  }

  const pushData = () => {
    const payload = JSON.stringify({
      route: routeGeoJson || null,
      segments: isNavigating ? null : segmentsGeoJson || null,
      traffic: trafficGeoJson || null,
      hazards,
    });
    webViewRef.current?.injectJavaScript(`window.updateSafeRouteData && window.updateSafeRouteData(${payload}); true;`);
  };

  useEffect(() => {
    pushData();
  }, [routeGeoJson, segmentsGeoJson, trafficGeoJson, hazards, isNavigating]);

  useEffect(() => {
    const cam = JSON.stringify({
      lat: centerLat,
      lon: centerLon,
      heading: heading || 0,
      isNavigating,
      northUp,
    });
    webViewRef.current?.injectJavaScript(`window.updateCamera && window.updateCamera(${cam}); true;`);
  }, [centerLat, centerLon, heading, isNavigating, northUp, recenterTrigger]);

  return (
    <View style={styles.container}>
      <WebView
        ref={webViewRef}
        source={{ html: initialHtmlRef.current }}
        style={styles.webview}
        javaScriptEnabled
        domStorageEnabled
        onLoadEnd={pushData}
        onMessage={(e) => {
          try {
            const msg = JSON.parse(e.nativeEvent.data);
            if (msg.type === 'hazard_tap' && onSelectHazard) {
              onSelectHazard(msg.hazard);
            }
          } catch {}
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, overflow: 'hidden' },
  webview: { flex: 1, backgroundColor: '#071E24' },
});
