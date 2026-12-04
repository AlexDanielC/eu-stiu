import { useEffect, useMemo, useRef } from 'react';
import L from 'leaflet';
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';

/**
 * Harta unui punct de întâlnire (OpenStreetMap). Se descarcă doar când e deschisă (lazy).
 * Marcajul se trage pe locul exact; un click / o atingere pe hartă îl mută acolo.
 */

// Marcaj propriu (HTML + CSS), cu animație de „cădere”: nu depinde de imaginile implicite Leaflet.
const pinIcon = (emoji: string) => L.divIcon({
  className: 'eustiu-pin',
  html: `<div class="eustiu-pin-inner"><span>${emoji}</span></div>`,
  iconSize: [44, 52],
  iconAnchor: [22, 50],
});

/** Recentrează harta doar când se schimbă `viewKey` (altă localitate, o adresă găsită), nu la fiecare mutare a marcajului. */
function Recenter({ lat, lng, zoom, viewKey }: { lat: number; lng: number; zoom: number; viewKey: string }) {
  const map = useMap();
  const latest = useRef({ lat, lng, zoom });
  latest.current = { lat, lng, zoom };
  useEffect(() => {
    const { lat: y, lng: x, zoom: z } = latest.current;
    map.setView([y, x], z, { animate: true });
  }, [map, viewKey]);
  return null;
}

function ClickToMove({ onMove }: { onMove: (lat: number, lng: number) => void }) {
  useMapEvents({ click: (event) => onMove(event.latlng.lat, event.latlng.lng) });
  return null;
}

export default function MeetingMap({ lat, lng, zoom, viewKey, emoji, onMove, label }: {
  lat: number; lng: number; zoom: number; viewKey: string; emoji: string; label: string;
  onMove: (lat: number, lng: number) => void;
}) {
  const markerRef = useRef<L.Marker>(null);
  const icon = useMemo(() => pinIcon(emoji), [emoji]);
  const handlers = useMemo(() => ({
    dragend: () => {
      const position = markerRef.current?.getLatLng();
      if (position) onMove(position.lat, position.lng);
    },
  }), [onMove]);

  return (
    <div className="overflow-hidden rounded-2xl border border-navy-100 shadow-inner" role="group" aria-label={label}>
      <MapContainer center={[lat, lng]} zoom={zoom} scrollWheelZoom={false} className="h-64 w-full sm:h-80" attributionControl>
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a>'
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          maxZoom={19}
        />
        <Recenter lat={lat} lng={lng} zoom={zoom} viewKey={viewKey} />
        <ClickToMove onMove={onMove} />
        <Marker position={[lat, lng]} icon={icon} draggable eventHandlers={handlers} ref={markerRef} keyboard={false} />
      </MapContainer>
    </div>
  );
}
