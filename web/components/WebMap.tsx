"use client";

import React, { useEffect, useRef } from "react";
import * as maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";

interface WebMapProps {
  center?: [number, number];
  routeGeoJson?: any;
  segmentsGeoJson?: any;
  hazards?: Array<{ latitude: number; longitude: number; category: string; status?: string; verification_status?: string }>;
}

export function WebMap({
  center = [79.9888, 12.6819],
  routeGeoJson,
  segmentsGeoJson,
  hazards = [],
}: WebMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    const map = new maplibregl.Map({
      container: containerRef.current,
      style: {
        version: 8,
        sources: {
          osm: {
            type: "raster",
            tiles: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"],
            tileSize: 256,
            attribution: "© OpenStreetMap contributors",
          },
        },
        layers: [{ id: "osm", type: "raster", source: "osm" }],
      },
      center,
      zoom: 12,
    });
    map.addControl(new maplibregl.NavigationControl(), "top-right");
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const applyLayers = () => {
      if (map.getLayer("segments-risk")) map.removeLayer("segments-risk");
      if (map.getSource("segments")) map.removeSource("segments");
      if (map.getLayer("route-line")) map.removeLayer("route-line");
      if (map.getLayer("route-glow")) map.removeLayer("route-glow");
      if (map.getSource("route")) map.removeSource("route");

      if (routeGeoJson) {
        map.addSource("route", {
          type: "geojson",
          data: { type: "Feature", properties: {}, geometry: routeGeoJson },
        });
        map.addLayer({
          id: "route-glow",
          type: "line",
          source: "route",
          paint: { "line-color": "#48DDEB", "line-width": 12, "line-opacity": 0.3, "line-blur": 4 },
        });
        map.addLayer({
          id: "route-line",
          type: "line",
          source: "route",
          paint: { "line-color": "#102F36", "line-width": 5 },
        });
      }

      if (segmentsGeoJson && segmentsGeoJson.features?.length > 0) {
        map.addSource("segments", {
          type: "geojson",
          data: segmentsGeoJson,
        });
        map.addLayer({
          id: "segments-risk",
          type: "line",
          source: "segments",
          paint: {
            "line-width": 7,
            "line-color": [
              "match",
              ["get", "risk_level"],
              "HIGH", "#EF4444",
              "MEDIUM", "#F59E0B",
              "LOW", "#10B981",
              "#94A3B8",
            ],
          },
        });
      }
    };

    if (map.isStyleLoaded()) applyLayers();
    else map.once("load", applyLayers);

    hazards.forEach((h) => {
      const st = h.verification_status || h.status || "pending";
      const color = st === "verified" ? "#DC2626" : "#D97706";
      new maplibregl.Marker({ color })
        .setLngLat([h.longitude, h.latitude])
        .setPopup(new maplibregl.Popup().setText(`${h.category} (${st})`))
        .addTo(map);
    });
  }, [routeGeoJson, segmentsGeoJson, hazards]);

  return <div ref={containerRef} className="h-full w-full rounded-2xl overflow-hidden bg-[#071E24]" />;
}
