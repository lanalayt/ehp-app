"use client";

import { useEffect, useRef } from "react";
import * as maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";

// Free, no-API-key vector tiles (OpenFreeMap) — no account/signup needed.
const STYLE_URL = "https://tiles.openfreemap.org/styles/liberty";

type LngLat = [number, number];

function emptyRoute(): GeoJSON.Feature<GeoJSON.LineString> {
  return { type: "Feature", properties: {}, geometry: { type: "LineString", coordinates: [] } };
}

export default function RunMap({ route }: { route: LngLat[] }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markerRef = useRef<maplibregl.Marker | null>(null);
  const hasFramedRef = useRef(false);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = new maplibregl.Map({
      container: containerRef.current,
      style: STYLE_URL,
      center: route[0] ?? [-98.5795, 39.8283],
      zoom: route[0] ? 16 : 3,
      attributionControl: false,
    });
    mapRef.current = map;
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), "bottom-right");

    const dot = document.createElement("div");
    dot.className = "h-4 w-4 rounded-full border-2 border-white bg-blue-500 shadow-[0_0_0_4px_rgba(59,130,246,0.3)]";
    markerRef.current = new maplibregl.Marker({ element: dot });

    map.on("load", () => {
      map.addSource("route", { type: "geojson", data: emptyRoute() });
      map.addLayer({
        id: "route-line",
        type: "line",
        source: "route",
        layout: { "line-cap": "round", "line-join": "round" },
        paint: { "line-color": "#c99f5c", "line-width": 4 },
      });
    });

    return () => {
      map.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const last = route[route.length - 1];
    if (!last) return;

    if (!markerRef.current!.getLngLat()) {
      markerRef.current!.setLngLat(last).addTo(map);
    } else {
      markerRef.current!.setLngLat(last);
    }

    const apply = () => {
      const source = map.getSource("route") as maplibregl.GeoJSONSource | undefined;
      source?.setData({
        type: "Feature",
        properties: {},
        geometry: { type: "LineString", coordinates: route },
      });
      if (!hasFramedRef.current) {
        hasFramedRef.current = true;
        map.jumpTo({ center: last, zoom: 17 });
      } else {
        map.easeTo({ center: last, duration: 600 });
      }
    };

    if (map.isStyleLoaded()) apply();
    else map.once("load", apply);
  }, [route]);

  return <div ref={containerRef} className="h-full w-full" />;
}
