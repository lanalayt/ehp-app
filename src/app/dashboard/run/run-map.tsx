"use client";

import { useEffect, useRef, useState } from "react";
import * as maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";

// Free, no-API-key vector tiles (OpenFreeMap) — no account/signup needed.
const STYLE_URL = "https://tiles.openfreemap.org/styles/liberty";

// MapLibre's default worker bundling doesn't resolve under Turbopack ("Worker
// failed to load"), which silently breaks all tile loading — the map style's
// background paints but no streets ever appear. Self-hosting the worker file
// (copied from node_modules/maplibre-gl/dist/) and pointing MapLibre at it
// directly sidesteps the bundler entirely.
maplibregl.setWorkerUrl("/maplibre-gl-worker.mjs");

type LngLat = [number, number];

// "live" follows the latest point as new ones come in (during a run).
// "summary" fits the camera to the whole route once, for the finished view.
export default function RunMap({
  route,
  mode = "live",
}: {
  route: LngLat[];
  mode?: "live" | "summary";
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markerRef = useRef<maplibregl.Marker | null>(null);
  const [ready, setReady] = useState(false);
  const firstPoint = route[0];

  // Don't create the map until a real GPS fix exists — constructing it with
  // a placeholder center/zoom (then trying to "correct" it afterward) is
  // what produced the zoomed-way-out map athletes were seeing.
  useEffect(() => {
    if (!containerRef.current || mapRef.current || !firstPoint) return;

    const map = new maplibregl.Map({
      container: containerRef.current,
      style: STYLE_URL,
      center: firstPoint,
      zoom: 17,
      attributionControl: false,
    });
    mapRef.current = map;
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), "bottom-right");

    const dot = document.createElement("div");
    dot.className =
      "h-4 w-4 rounded-full border-2 border-white bg-blue-500 shadow-[0_0_0_4px_rgba(59,130,246,0.3)]";
    markerRef.current = new maplibregl.Marker({ element: dot }).setLngLat(firstPoint).addTo(map);

    map.on("load", () => {
      map.addSource("route", {
        type: "geojson",
        data: { type: "Feature", properties: {}, geometry: { type: "LineString", coordinates: [] } },
      });
      map.addLayer({
        id: "route-line",
        type: "line",
        source: "route",
        layout: { "line-cap": "round", "line-join": "round" },
        paint: { "line-color": "#c99f5c", "line-width": 4 },
      });
      setReady(true);
    });

    return () => {
      map.remove();
      mapRef.current = null;
      setReady(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [Boolean(firstPoint)]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready || route.length === 0) return;

    const source = map.getSource("route") as maplibregl.GeoJSONSource | undefined;
    source?.setData({
      type: "Feature",
      properties: {},
      geometry: { type: "LineString", coordinates: route },
    });

    const last = route[route.length - 1];
    markerRef.current?.setLngLat(last);

    if (mode === "summary") {
      if (route.length > 1) {
        const lons = route.map((c) => c[0]);
        const lats = route.map((c) => c[1]);
        map.fitBounds(
          [
            [Math.min(...lons), Math.min(...lats)],
            [Math.max(...lons), Math.max(...lats)],
          ],
          { padding: 48, duration: 0 }
        );
      }
    } else {
      map.easeTo({ center: last, duration: 500 });
    }
  }, [route, ready, mode]);

  return <div ref={containerRef} className="h-full w-full" />;
}
