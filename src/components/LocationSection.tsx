import { useCallback, useEffect, useRef, useState } from 'react';
import {
  APIProvider,
  APILoadingStatus,
  AdvancedMarker,
  InfoWindow,
  Map as GoogleMap,
  Pin,
  useAdvancedMarkerRef,
  useApiLoadingStatus,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import { LocateFixed, MapPin } from 'lucide-react';
import { LOCATION_DIRECTIONS } from '../data/projectData';

const GOOGLE_MAPS_API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined;

// Global neutral view before live Place.searchByText resolves
const INITIAL_WORLD_CENTER = { lat: 22.54992, lng: 0 };

interface ResolvedPlace {
  name: string;
  address: string;
  location: { lat: number; lng: number };
  attributions: string[];
}

function isQuotaError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return (
    msg.includes('RESOURCE_EXHAUSTED') ||
    msg.includes('OVER_QUERY_LIMIT') ||
    msg.includes('429') ||
    msg.includes('QuotaExceeded')
  );
}

interface VisionParkMapInnerProps {
  mapTypeId: 'roadmap' | 'hybrid';
  recenterSignal: number;
  onPlaceResolved: (place: ResolvedPlace | null) => void;
  onLookupError: (msg: string | null) => void;
}

function VisionParkMapInner({
  mapTypeId,
  recenterSignal,
  onPlaceResolved,
  onLookupError,
}: VisionParkMapInnerProps) {
  const map = useMap();
  const placesLib = useMapsLibrary('places');
  const [markerRef, marker] = useAdvancedMarkerRef();
  const [resolvedPlace, setResolvedPlace] = useState<ResolvedPlace | null>(null);
  const [infoOpen, setInfoOpen] = useState(true);

  const onPlaceResolvedRef = useRef(onPlaceResolved);
  const onLookupErrorRef = useRef(onLookupError);
  onPlaceResolvedRef.current = onPlaceResolved;
  onLookupErrorRef.current = onLookupError;

  const lastFetchedKeyRef = useRef<string | null>(null);
  const inFlightRef = useRef<{ key: string; promise: Promise<void> } | null>(null);

  useEffect(() => {
    if (map) {
      map.setMapTypeId(mapTypeId);
    }
  }, [map, mapTypeId]);

  useEffect(() => {
    if (!placesLib || !map) return;

    const requestKey = 'bzd-26-national-garden-park';
    if (lastFetchedKeyRef.current === requestKey) return;

    let cancelled = false;

    const runLookup = async () => {
      try {
        const primaryResp = await placesLib.Place.searchByText({
          textQuery: 'Үндэсний цэцэрлэгт хүрээлэн, БЗД 26 хороо, Улаанбаатар',
          fields: ['displayName', 'location', 'formattedAddress'],
          language: 'mn',
          region: 'MN',
          maxResultCount: 1,
          internalUsageAttributionIds: ['gmp_mcp_codeassist_v1_aistudio'],
        });

        let targetPlace = primaryResp.places?.[0];

        if (!targetPlace?.location) {
          const fallbackResp = await placesLib.Place.searchByText({
            textQuery: 'National Garden Park Ulaanbaatar',
            fields: ['displayName', 'location', 'formattedAddress'],
            language: 'mn',
            region: 'MN',
            maxResultCount: 1,
            internalUsageAttributionIds: ['gmp_mcp_codeassist_v1_aistudio'],
          });
          targetPlace = fallbackResp.places?.[0];
        }

        if (cancelled) return;
        lastFetchedKeyRef.current = requestKey;

        if (targetPlace?.location) {
          const locLiteral = {
            lat: targetPlace.location.lat(),
            lng: targetPlace.location.lng(),
          };
          const attrList: string[] = [];
          if (Array.isArray(targetPlace.attributions)) {
            targetPlace.attributions.forEach((a: { provider?: string | null }) => {
              if (a.provider) attrList.push(a.provider);
            });
          }

          const info: ResolvedPlace = {
            name: targetPlace.displayName || 'Vision Park',
            address: targetPlace.formattedAddress || '',
            location: locLiteral,
            attributions: attrList,
          };

          setResolvedPlace(info);
          onPlaceResolvedRef.current(info);
          onLookupErrorRef.current(null);
          map.panTo(locLiteral);
          map.setZoom(15);
        } else {
          onLookupErrorRef.current('Байршлын мэдээлэл олдсонгүй.');
        }
      } catch (err) {
        if (cancelled) return;
        lastFetchedKeyRef.current = requestKey;
        if (isQuotaError(err)) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
        onLookupErrorRef.current('Газрын зургийн байршил ачаалахад алдаа гарлаа.');
      }
    };

    if (!inFlightRef.current || inFlightRef.current.key !== requestKey) {
      inFlightRef.current = { key: requestKey, promise: runLookup() };
    } else {
      void inFlightRef.current.promise;
    }

    return () => {
      cancelled = true;
    };
  }, [placesLib, map]);

  useEffect(() => {
    if (recenterSignal > 0 && map && resolvedPlace) {
      map.panTo(resolvedPlace.location);
      map.setZoom(15);
      setInfoOpen(true);
    }
  }, [recenterSignal, map, resolvedPlace]);

  const handleCloseInfo = useCallback(() => setInfoOpen(false), []);

  if (!resolvedPlace) return null;

  return (
    <>
      <AdvancedMarker
        ref={markerRef}
        position={resolvedPlace.location}
        title={resolvedPlace.name}
        onClick={() => setInfoOpen(true)}
      >
        <Pin
          background="#C8A977"
          borderColor="#0B0D0E"
          glyphColor="#0B0D0E"
          scale={1.2}
        />
      </AdvancedMarker>

      {infoOpen && marker && (
        <InfoWindow anchor={marker} onCloseClick={handleCloseInfo} maxWidth={260}>
          <div className="p-1 text-[#0B0D0E]">
            <p className="text-xs font-semibold tracking-wide text-[#8A6D3F] mb-0.5">
              Vision Park · БЗД, 26-р хороо
            </p>
            <p className="text-sm font-semibold text-[#0B0D0E]">
              {resolvedPlace.name}
            </p>
            {resolvedPlace.address && (
              <p className="text-xs text-[#0B0D0E]/75 mt-1 leading-snug">
                {resolvedPlace.address}
              </p>
            )}
            {resolvedPlace.attributions.length > 0 && (
              <p className="text-[10px] text-[#0B0D0E]/55 mt-1.5">
                {resolvedPlace.attributions.join(' · ')}
              </p>
            )}
          </div>
        </InfoWindow>
      )}
    </>
  );
}

function MapStatusOverlay() {
  const status = useApiLoadingStatus();
  if (status === APILoadingStatus.FAILED || status === APILoadingStatus.AUTH_FAILURE) {
    return (
      <div className="absolute inset-0 flex items-center justify-center bg-[#0B0D0E]/90 p-6 text-center z-10">
        <p className="text-sm text-[#F3F1EC]/80 max-w-sm">
          Google Maps ачаалахад алдаа гарлаа. API тохиргоо болон сүлжээгээ шалгана уу.
        </p>
      </div>
    );
  }
  return null;
}

export default function LocationSection() {
  const [activeDirection, setActiveDirection] = useState<string>('south');
  const [mapTypeId, setMapTypeId] = useState<'roadmap' | 'hybrid'>('roadmap');
  const [recenterSignal, setRecenterSignal] = useState(0);
  const [resolvedPlace, setResolvedPlace] = useState<ResolvedPlace | null>(null);
  const [lookupError, setLookupError] = useState<string | null>(null);

  return (
    <section
      id="location"
      className="py-20 md:py-28 border-t border-white/12 bg-[#0B0D0E]/42 backdrop-blur-sm"
    >
      <div className="max-w-[1200px] mx-auto px-6 md:px-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-stretch">
          {/* Left column: Location context & directional surroundings */}
          <div className="lg:col-span-5 flex flex-col justify-between">
            <div>
              <p className="text-xs font-medium text-[#C8A977] tracking-wide mb-2">
                Төслийн байршил · БЗД, 26-р хороо
              </p>
              <h2 className="font-display text-3xl md:text-5xl font-medium tracking-tight text-[#F3F1EC] mb-4">
                Үндэсний цэцэрлэгт хүрээлэн
              </h2>
              <p className="text-sm md:text-base leading-relaxed text-[#F3F1EC]/78 mb-8">
                Баянзүрх дүүргийн 26-р хороо, Үндэсний цэцэрлэгт хүрээлэнгийн
                дэргэд цэвэр агаар, ногоон бүс болон хотын дэд бүтцийг хослуулсан байршил.
              </p>
            </div>

            <div className="divide-y divide-white/10 luxury-glass-subtle rounded-xl overflow-hidden">
              {LOCATION_DIRECTIONS.map((item) => {
                const isActive = activeDirection === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveDirection(item.id)}
                    onMouseEnter={() => setActiveDirection(item.id)}
                    className={`w-full text-left py-4 px-4 transition-colors cursor-pointer ${
                      isActive ? 'bg-white/[0.11]' : 'hover:bg-white/[0.05]'
                    }`}
                  >
                    <div className="flex items-center gap-2 text-xs text-[#C8A977] font-medium mb-1">
                      <span>{item.direction}</span>
                    </div>
                    <div className="text-sm md:text-base font-medium text-[#F3F1EC]">
                      {item.title}
                    </div>
                    <div className="text-xs text-[#F3F1EC]/60 mt-0.5">
                      {item.note}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right column: Live Google Maps Location View */}
          <div className="lg:col-span-7 luxury-glass luxury-glass-shine rounded-xl overflow-hidden flex flex-col justify-between">
            <div className="relative z-[2] px-5 py-4 border-b border-white/12 flex flex-wrap items-center justify-between gap-3 bg-[#0B0D0E]/35">
              <div className="flex items-center gap-2 text-xs text-[#F3F1EC]/85 min-w-0">
                <MapPin className="w-4 h-4 text-[#C8A977] shrink-0" aria-hidden="true" />
                <span className="truncate">
                  {resolvedPlace?.address || 'БЗД, 26-р хороо · Үндэсний цэцэрлэгт хүрээлэн'}
                </span>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <div
                  className="inline-flex items-center p-0.5 bg-[#0B0D0E]/65 border border-white/12 rounded-lg"
                  role="group"
                  aria-label="Газрын зургийн төрөл"
                >
                  <button
                    type="button"
                    onClick={() => setMapTypeId('roadmap')}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      mapTypeId === 'roadmap'
                        ? 'bg-[#C8A977] text-[#0B0D0E] font-semibold'
                        : 'text-[#F3F1EC]/75 hover:text-[#F3F1EC]'
                    }`}
                  >
                    Газрын зураг
                  </button>
                  <button
                    type="button"
                    onClick={() => setMapTypeId('hybrid')}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      mapTypeId === 'hybrid'
                        ? 'bg-[#C8A977] text-[#0B0D0E] font-semibold'
                        : 'text-[#F3F1EC]/75 hover:text-[#F3F1EC]'
                    }`}
                  >
                    Хиймэл дагуул
                  </button>
                </div>

                {resolvedPlace && (
                  <button
                    type="button"
                    onClick={() => setRecenterSignal((s) => s + 1)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#0B0D0E]/65 border border-white/12 text-xs font-medium text-[#F3F1EC]/85 hover:text-[#F3F1EC] hover:border-[#C8A977]/60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    title="Байршил дээр төвлөрүүлэх"
                  >
                    <LocateFixed className="w-3.5 h-3.5 text-[#C8A977]" aria-hidden="true" />
                    <span>Төвлөрүүлэх</span>
                  </button>
                )}
              </div>
            </div>

            {/* Explicit sized container required for Google Maps (CF2) */}
            <div className="relative w-full h-[420px] md:h-[480px] bg-[#131618]">
              {!GOOGLE_MAPS_API_KEY ? (
                <div className="w-full h-full flex items-center justify-center p-6 text-center">
                  <p className="text-sm text-[#F3F1EC]/70 max-w-sm">
                    Google Maps API түлхүүр тохируулагдаагүй байна.
                  </p>
                </div>
              ) : (
                <APIProvider
                  apiKey={GOOGLE_MAPS_API_KEY}
                  language="mn"
                  region="MN"
                >
                  <MapStatusOverlay />
                  <GoogleMap
                    mapId="DEMO_MAP_ID"
                    defaultCenter={INITIAL_WORLD_CENTER}
                    defaultZoom={3}
                    colorScheme="DARK"
                    gestureHandling="cooperative"
                    disableDefaultUI={true}
                    zoomControl={true}
                    internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
                    style={{ width: '100%', height: '100%' }}
                  >
                    <VisionParkMapInner
                      mapTypeId={mapTypeId}
                      recenterSignal={recenterSignal}
                      onPlaceResolved={setResolvedPlace}
                      onLookupError={setLookupError}
                    />
                  </GoogleMap>
                </APIProvider>
              )}

              {lookupError && (
                <div className="absolute bottom-3 left-3 right-3 px-3 py-2 rounded-lg bg-[#0B0D0E]/90 border border-white/10 text-xs text-[#F3F1EC]/80">
                  {lookupError}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
