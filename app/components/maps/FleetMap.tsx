import "leaflet/dist/leaflet.css";
import type { Map as LeafletMap, Marker, LayerGroup } from "leaflet";
import { useEffect, useRef, useState } from "react";

export type MarkerTone = "fresh" | "stale" | "selected";

export interface MapMarker {
  id: string;
  lat: number;
  lng: number;
  label: string;
  tone: MarkerTone;
  heading?: number | null;
}

export interface MapStop {
  id: string;
  lat: number;
  lng: number;
  order: number;
  name: string;
}

interface FleetMapProps {
  markers?: MapMarker[];
  stops?: MapStop[];
  selectedId?: string | null;
  onSelect?: (id: string) => void;
  /** Connect stops in order. This is an illustrative sequence, NOT road geometry. */
  connectStops?: boolean;
  className?: string;
}

const COLORS: Record<MarkerTone, string> = { fresh: "#047857", stale: "#b45309", selected: "#0369a1" };
// Default view centred on the project's home region until real data arrives.
const DEFAULT_CENTER: [number, number] = [22.8, 86.2];

/**
 * Imperative Leaflet wrapper: the map and its markers are created once and then
 * mutated in place (setLatLng) so GPS updates never rebuild the map. Leaflet is
 * imported dynamically because it touches `window` and the app renders on the server.
 */
export function FleetMap({ markers = [], stops = [], selectedId, onSelect, connectStops, className }: FleetMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<LeafletMap | null>(null);
  const leafletRef = useRef<typeof import("leaflet") | null>(null);
  const markerLayer = useRef<Map<string, { marker: Marker; tone: MarkerTone; label: string }>>(new Map());
  const stopLayer = useRef<LayerGroup | null>(null);
  const fittedRef = useRef(false);
  const lastFocusRef = useRef<string | null>(null);
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;
  const [ready, setReady] = useState(false);

  // Create the map once.
  useEffect(() => {
    let cancelled = false;
    let resizeObserver: ResizeObserver | null = null;
    (async () => {
      const mod = await import("leaflet");
      const L = ((mod as unknown as { default?: typeof mod }).default ?? mod) as typeof import("leaflet");
      if (cancelled || !containerRef.current || mapRef.current) return;
      leafletRef.current = L;
      const map = L.map(containerRef.current, { zoomControl: true }).setView(DEFAULT_CENTER, 11);
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      }).addTo(map);
      stopLayer.current = L.layerGroup().addTo(map);
      mapRef.current = map;
      resizeObserver = new ResizeObserver(() => map.invalidateSize());
      resizeObserver.observe(containerRef.current);
      setReady(true);
    })();
    return () => {
      cancelled = true;
      resizeObserver?.disconnect();
      markerLayer.current.clear();
      mapRef.current?.remove();
      mapRef.current = null;
      stopLayer.current = null;
      fittedRef.current = false;
      setReady(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync bus markers in place.
  useEffect(() => {
    const L = leafletRef.current;
    const map = mapRef.current;
    if (!ready || !L || !map) return;

    const makeIcon = (m: MapMarker, tone: MarkerTone) => {
      const el = document.createElement("div");
      el.style.cssText = `display:flex;align-items:center;gap:4px;transform:translate(-50%,-50%);white-space:nowrap`;
      const dot = document.createElement("span");
      dot.style.cssText = `display:inline-block;width:14px;height:14px;border-radius:9999px;background:${COLORS[tone]};border:2px solid #fff;box-shadow:0 0 0 1px ${COLORS[tone]}`;
      if (typeof m.heading === "number") {
        dot.style.borderTopColor = "#fde68a";
        dot.style.transform = `rotate(${m.heading}deg)`;
      }
      const text = document.createElement("span");
      text.textContent = m.label;
      text.style.cssText = `font:600 11px system-ui,sans-serif;background:#fff;color:#0f172a;padding:1px 5px;border-radius:4px;box-shadow:0 1px 2px rgba(0,0,0,.25)`;
      el.append(dot, text);
      return L.divIcon({ html: el, className: "rs-marker", iconSize: [0, 0] });
    };

    const seen = new Set<string>();
    for (const m of markers) {
      seen.add(m.id);
      const existing = markerLayer.current.get(m.id);
      if (existing) {
        existing.marker.setLatLng([m.lat, m.lng]);
        const heading = typeof m.heading === "number" ? m.heading : null;
        if (existing.tone !== m.tone || existing.label !== m.label || existing.heading !== heading) {
          existing.marker.setIcon(makeIcon(m, m.tone));
          existing.tone = m.tone;
          existing.label = m.label;
          existing.heading = heading;
        }
      } else {
        const marker = L.marker([m.lat, m.lng], { icon: makeIcon(m, m.tone), keyboard: true, title: m.label }).addTo(map);
        marker.on("click", () => onSelectRef.current?.(m.id));
        markerLayer.current.set(m.id, { marker, tone: m.tone, label: m.label, heading: typeof m.heading === "number" ? m.heading : null });
      }
    }
    for (const [id, entry] of markerLayer.current) {
      if (!seen.has(id)) {
        entry.marker.remove();
        markerLayer.current.delete(id);
      }
    }

    if (!fittedRef.current && markers.length > 0 && stops.length === 0) {
      const bounds = L.latLngBounds(markers.map((m) => [m.lat, m.lng] as [number, number]));
      map.fitBounds(bounds, { padding: [48, 48], maxZoom: 15 });
      fittedRef.current = true;
    }
  }, [markers, ready, stops.length]);

  // Focus the selected bus once per selection (not on every GPS tick).
  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map || !selectedId || lastFocusRef.current === selectedId) return;
    const entry = markerLayer.current.get(selectedId);
    if (entry) {
      map.flyTo(entry.marker.getLatLng(), Math.max(map.getZoom(), 14), { duration: 0.6 });
      lastFocusRef.current = selectedId;
    }
  }, [selectedId, ready, markers]);

  useEffect(() => {
    if (!selectedId) lastFocusRef.current = null;
  }, [selectedId]);

  // Stops (+ optional illustrative connector) are redrawn only when they change.
  useEffect(() => {
    const L = leafletRef.current;
    const map = mapRef.current;
    const layer = stopLayer.current;
    if (!ready || !L || !map || !layer) return;
    layer.clearLayers();
    if (stops.length === 0) return;
    const ordered = [...stops].sort((a, b) => a.order - b.order);
    if (connectStops && ordered.length > 1) {
      L.polyline(
        ordered.map((s) => [s.lat, s.lng] as [number, number]),
        { color: "#10b981", weight: 3, opacity: 0.7, dashArray: "6 8" },
      ).addTo(layer);
    }
    for (const s of ordered) {
      const el = document.createElement("div");
      el.textContent = String(s.order);
      el.style.cssText =
        "width:22px;height:22px;border-radius:9999px;background:#fff;border:2px solid #047857;color:#047857;font:700 11px system-ui,sans-serif;display:flex;align-items:center;justify-content:center;transform:translate(-50%,-50%)";
      const marker = L.marker([s.lat, s.lng], {
        icon: L.divIcon({ html: el, className: "rs-marker", iconSize: [0, 0] }),
        title: s.name,
      });
      marker.bindTooltip(`${s.order}. ${s.name}`);
      marker.addTo(layer);
    }
    map.fitBounds(L.latLngBounds(ordered.map((s) => [s.lat, s.lng] as [number, number])), {
      padding: [40, 40],
      maxZoom: 16,
    });
  }, [stops, connectStops, ready]);

  return <div ref={containerRef} className={className ?? "h-full w-full"} role="application" aria-label="Map" />;
}

