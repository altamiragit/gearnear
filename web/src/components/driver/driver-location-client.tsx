"use client";
import { useEffect, useRef, useState, useCallback } from "react";
import { Navigation, Radio, MapPin, ShieldCheck, Loader2 } from "lucide-react";
import { recordDriverLocation } from "@/lib/api/driver";
import type { UserSession } from "@/types/auth";
import { toast } from "sonner";

const MIN_SEND_INTERVAL_MS = 15_000;

interface Fix {
  lat: number;
  lng: number;
  accuracy: number;
  at: number;
}

export function DriverLocationClient({ user }: { user: UserSession }) {
  const [online, setOnline] = useState(false);
  const [fix, setFix] = useState<Fix | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pings, setPings] = useState(0);
  const [lastSentAt, setLastSentAt] = useState<number | null>(null);

  const watchIdRef = useRef<number | null>(null);
  const lastSentRef = useRef<number>(0);
  const sendingRef = useRef(false);

  const send = useCallback(async (lat: number, lng: number) => {
    if (sendingRef.current) return;
    sendingRef.current = true;
    try {
      await recordDriverLocation(user.accessToken, lat, lng);
      lastSentRef.current = Date.now();
      setLastSentAt(lastSentRef.current);
      setPings(p => p + 1);
      setError(null);
    } catch {
      setError("Couldn't reach the server — will retry on the next update.");
    } finally {
      sendingRef.current = false;
    }
  }, [user.accessToken]);

  const stop = useCallback(() => {
    if (watchIdRef.current !== null) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    setOnline(false);
  }, []);

  const start = useCallback(() => {
    if (typeof navigator === "undefined" || !("geolocation" in navigator)) {
      setError("This device doesn't support location sharing.");
      return;
    }
    setError(null);
    setOnline(true);
    lastSentRef.current = 0;
    watchIdRef.current = navigator.geolocation.watchPosition(
      (pos) => {
        const { latitude, longitude, accuracy } = pos.coords;
        setFix({ lat: latitude, lng: longitude, accuracy, at: Date.now() });
        if (Date.now() - lastSentRef.current >= MIN_SEND_INTERVAL_MS) {
          void send(latitude, longitude);
        }
      },
      (err) => {
        setError(
          err.code === err.PERMISSION_DENIED
            ? "Location permission denied. Enable it in your browser settings to go online."
            : "Couldn't get your location. Check that location services are on."
        );
        toast.error("Location sharing stopped");
        stop();
      },
      { enableHighAccuracy: true, maximumAge: 5_000, timeout: 20_000 }
    );
  }, [send, stop]);

  // Clean up the watcher on unmount.
  useEffect(() => () => {
    if (watchIdRef.current !== null) navigator.geolocation.clearWatch(watchIdRef.current);
  }, []);

  const mapHref = fix ? `https://www.google.com/maps/search/?api=1&query=${fix.lat},${fix.lng}` : "#";

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-3xl font-display font-bold text-neutral-900">Location sharing</h1>
        <p className="mt-1 text-neutral-500">
          Go online during your shift so your supplier can track live deliveries.
        </p>
      </div>

      <div className="bg-white rounded-2xl border border-neutral-200 p-6 sm:p-8">
        {/* Status header */}
        <div className="flex items-center gap-3 mb-6">
          <span className="relative flex h-3 w-3">
            {online && (
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75" />
            )}
            <span className={`relative inline-flex rounded-full h-3 w-3 ${online ? "bg-green-500" : "bg-neutral-300"}`} />
          </span>
          <span className={`text-sm font-semibold ${online ? "text-green-700" : "text-neutral-500"}`}>
            {online ? "Online — sharing location" : "Offline"}
          </span>
        </div>

        {/* Toggle */}
        <button
          onClick={online ? stop : start}
          className={`w-full sm:w-auto flex items-center justify-center gap-2 px-6 py-3 rounded-xl font-medium text-white transition-colors ${
            online ? "bg-red-600 hover:bg-red-700" : "bg-primary-700 hover:bg-primary-800"
          }`}
        >
          {online ? <><Radio className="w-5 h-5" /> Stop sharing</> : <><Navigation className="w-5 h-5" /> Go online</>}
        </button>

        {error && (
          <p className="mt-4 text-sm bg-red-50 text-red-700 rounded-lg px-3 py-2">{error}</p>
        )}

        {/* Live readout */}
        {online && (
          <div className="mt-6 grid sm:grid-cols-3 gap-4">
            <Readout label="Latitude"  value={fix ? fix.lat.toFixed(5) : "—"} />
            <Readout label="Longitude" value={fix ? fix.lng.toFixed(5) : "—"} />
            <Readout label="Accuracy"  value={fix ? `±${Math.round(fix.accuracy)} m` : "—"} />
          </div>
        )}

        {online && (
          <div className="mt-4 flex items-center justify-between text-sm text-neutral-500">
            <span className="flex items-center gap-1.5">
              {fix ? <MapPin className="w-4 h-4 text-primary-600" /> : <Loader2 className="w-4 h-4 animate-spin" />}
              {pings > 0 ? `${pings} update${pings === 1 ? "" : "s"} sent` : "Acquiring signal…"}
              {lastSentAt && ` · last ${new Date(lastSentAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`}
            </span>
            {fix && (
              <a href={mapHref} target="_blank" rel="noopener noreferrer"
                 className="text-primary-600 hover:text-primary-700 font-medium">
                View on map
              </a>
            )}
          </div>
        )}
      </div>

      {/* Privacy note */}
      <div className="mt-6 flex items-start gap-3 text-sm text-neutral-500 bg-neutral-100 rounded-xl px-4 py-3">
        <ShieldCheck className="w-5 h-5 text-neutral-400 flex-shrink-0 mt-0.5" />
        <p>
          Your location is only shared while you&apos;re online, and only with {" "}
          <span className="font-medium text-neutral-700">your supplier</span> for the deliveries assigned to you.
          It stops the moment you go offline or close this page.
        </p>
      </div>
    </div>
  );
}

function Readout({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-neutral-50 rounded-xl p-4 border border-neutral-100">
      <p className="text-xs text-neutral-500">{label}</p>
      <p className="mt-1 font-mono text-lg font-semibold text-neutral-900">{value}</p>
    </div>
  );
}
