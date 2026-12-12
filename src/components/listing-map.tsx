import { useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import type * as Leaflet from "leaflet";

import { useLang } from "@/hooks/use-lang";
import { cityLabel, cityView, findCity } from "@/lib/cities";
import { formatEuro } from "@/lib/i18n";
import { localized, type Listing } from "@/lib/listings";

type LeafletModule = typeof import("leaflet");

/**
 * Approximate map view: every pin is a circle around the district or city
 * centre, never a street address. Without a chosen city the map opens on the
 * whole of Germany. A room in a town outside the covered list ("Other") has no
 * point of its own and is left off the map. Leaflet is imported in the browser
 * only — it touches `document` at load time and would break server rendering.
 */
export function ListingMap({ listings, city }: { listings: Listing[]; city?: string | undefined }) {
  const { lang, t } = useLang();
  const navigate = useNavigate();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<Leaflet.Map | null>(null);
  const layerRef = useRef<Leaflet.LayerGroup | null>(null);
  const leafletRef = useRef<LeafletModule | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let map: Leaflet.Map | null = null;

    void (async () => {
      const module = await import("leaflet");
      await import("leaflet/dist/leaflet.css");
      if (cancelled || !containerRef.current) return;
      const L = (module.default ?? module) as LeafletModule;

      const start = cityView(city);
      map = L.map(containerRef.current, {
        center: [start.lat, start.lng],
        zoom: start.zoom,
        scrollWheelZoom: true,
        zoomControl: true,
      });
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a>',
      }).addTo(map);

      leafletRef.current = L;
      mapRef.current = map;
      layerRef.current = L.layerGroup().addTo(map);
      setReady(true);
    })();

    return () => {
      cancelled = true;
      map?.remove();
      mapRef.current = null;
      layerRef.current = null;
      leafletRef.current = null;
      setReady(false);
    };
  }, [city]);

  useEffect(() => {
    const L = leafletRef.current;
    const map = mapRef.current;
    const layer = layerRef.current;
    if (!ready || !L || !map || !layer) return;

    layer.clearLayers();
    const points: Leaflet.LatLngExpression[] = [];

    for (const listing of listings) {
      // A town Zwihome has no coordinates for is shown in the list, not on the map.
      if (!findCity(listing.city)) continue;
      const { title } = localized(listing, lang);
      const point: Leaflet.LatLngExpression = [listing.lat, listing.lng];
      points.push(point);

      const circle = L.circle(point, {
        radius: 240,
        color: "#1c1b22",
        weight: 1.5,
        fillColor: "#f3c518",
        fillOpacity: 0.45,
      });

      const popup = document.createElement("div");
      popup.className = "space-y-0.5";
      const heading = document.createElement("p");
      heading.textContent = title;
      heading.style.fontWeight = "600";
      heading.style.margin = "0";
      const meta = document.createElement("p");
      meta.textContent = `${cityLabel(listing.city, lang)} · ${listing.district} · ${formatEuro(listing.rent_warm)} ${t("card.perMonth")}`;
      meta.style.margin = "0";
      meta.style.fontSize = "12px";
      popup.append(heading, meta);

      circle.bindPopup(popup, { closeButton: false, offset: [0, -2] });
      circle.on("click", () => {
        void navigate({ to: "/listings/$id", params: { id: listing.id } });
      });
      circle.addTo(layer);
    }

    if (points.length > 0) {
      map.fitBounds(L.latLngBounds(points), { padding: [28, 28], maxZoom: 13 });
    } else {
      // Nothing to fit: keep the chosen city (or the whole country) in view.
      const view = cityView(city);
      map.setView([view.lat, view.lng], view.zoom);
    }
  }, [listings, lang, navigate, ready, t, city]);

  return (
    <div className="space-y-2">
      <div
        ref={containerRef}
        role="application"
        aria-label={t("results.map")}
        className="relative z-0 h-[58vh] min-h-[340px] w-full overflow-hidden rounded-2xl border border-border bg-secondary"
      />
      <p className="text-xs text-muted-foreground">{t("map.note")}</p>
    </div>
  );
}
