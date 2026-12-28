import React, { useState } from 'react';
import {
  APIProvider,
  AdvancedMarker,
  InfoWindow,
  Map as GoogleMap,
  Pin,
} from '@vis.gl/react-google-maps';
import { Clock, ExternalLink, Mail, MapPin, Phone } from 'lucide-react';
import type { CafeSettings } from '../../types/cafe.ts';
import { sanitizeExternalUrl } from '../../utils/format.ts';

interface CafeMapSectionProps {
  settings: CafeSettings;
  mapsQuotaExceeded: boolean;
}

export function CafeMapSection({ settings, mapsQuotaExceeded }: CafeMapSectionProps) {
  const [infoOpen, setInfoOpen] = useState(true);
  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '';

  const lat = Number(settings.latitude) || 40.7242;
  const lng = Number(settings.longitude) || -73.9963;
  const position = { lat, lng };

  const fullAddress = `${settings.address}, ${settings.city}, ${settings.state} ${settings.zipCode}`;
  const directionsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    `${settings.cafeName} ${fullAddress}`
  )}`;

  return (
    <section id="location" className="py-20 lg:py-28 bg-[#F2EBE0] border-t border-[#E5DCD0]">
      <div className="max-w-7xl mx-auto px-5 sm:px-8">
        <div className="max-w-2xl mb-12">
          <p className="text-sm font-medium text-[#875525] mb-2">Visit Our Coffee House</p>
          <h2 className="font-editorial text-4xl sm:text-5xl font-semibold text-[#1C1612]">
            Find Us in the Neighborhood
          </h2>
          <p className="mt-3 text-[#5A4B3E] text-base leading-relaxed">
            Pull up a chair at our white oak communal table or swing by the counter for warm
            morning pastries and freshly pulled espresso.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          {/* Contact & Hours Column */}
          <div className="lg:col-span-5 bg-[#FAF7F2] border border-[#E5DCD0] rounded-xl p-7 sm:p-8 flex flex-col justify-between space-y-8">
            <div className="space-y-6">
              <div className="flex items-start gap-3.5">
                <MapPin className="w-5 h-5 text-[#A66E38] mt-0.5 shrink-0" />
                <div>
                  <h3 className="font-sans text-sm font-semibold text-[#1C1612]">Address</h3>
                  <p className="text-sm text-[#5A4B3E] mt-1">{fullAddress}</p>
                  <a
                    href={directionsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#875525] hover:text-[#1C1612] mt-2 transition-colors"
                  >
                    <span>Open in Google Maps</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <Phone className="w-5 h-5 text-[#A66E38] mt-0.5 shrink-0" />
                <div>
                  <h3 className="font-sans text-sm font-semibold text-[#1C1612]">Phone</h3>
                  <a
                    href={`tel:${settings.phone.replace(/[^\d+]/g, '')}`}
                    className="text-sm text-[#5A4B3E] hover:text-[#1C1612] mt-1 block tabular-nums"
                  >
                    {settings.phone}
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <Mail className="w-5 h-5 text-[#A66E38] mt-0.5 shrink-0" />
                <div>
                  <h3 className="font-sans text-sm font-semibold text-[#1C1612]">Email</h3>
                  <a
                    href={`mailto:${settings.email}`}
                    className="text-sm text-[#5A4B3E] hover:text-[#1C1612] mt-1 block"
                  >
                    {settings.email}
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-3.5 pt-4 border-t border-[#E8DFD3]">
                <Clock className="w-5 h-5 text-[#A66E38] mt-0.5 shrink-0" />
                <div className="w-full">
                  <h3 className="font-sans text-sm font-semibold text-[#1C1612] mb-2.5">
                    Opening Hours
                  </h3>
                  <dl className="space-y-1.5 text-sm">
                    {(settings.businessHours || []).map((entry) => (
                      <div key={entry.day} className="flex items-center justify-between gap-4">
                        <dt className="text-[#5A4B3E]">{entry.day}</dt>
                        <dd className="font-mono text-xs tabular-nums text-[#1C1612]">
                          {entry.closed ? 'Closed' : `${entry.open} – ${entry.close}`}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </div>
              </div>
            </div>

            <div className="pt-5 border-t border-[#E8DFD3] flex items-center gap-6 text-sm font-medium text-[#5A4B3E]">
              <a
                href={sanitizeExternalUrl(settings.instagramUrl)}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-[#1C1612] underline underline-offset-4 decoration-[#D4C3AE] transition-colors"
              >
                Instagram
              </a>
              <a
                href={sanitizeExternalUrl(settings.facebookUrl)}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-[#1C1612] underline underline-offset-4 decoration-[#D4C3AE] transition-colors"
              >
                Facebook
              </a>
            </div>
          </div>

          {/* Interactive Google Map Column */}
          <div className="lg:col-span-7 rounded-xl overflow-hidden border border-[#E5DCD0] bg-[#E8DFD3] min-h-[420px] h-full">
            {apiKey && !mapsQuotaExceeded ? (
              <APIProvider apiKey={apiKey} language="en" region="US">
                <div className="w-full h-[420px] lg:h-full min-h-[420px]">
                  <GoogleMap
                    defaultCenter={position}
                    defaultZoom={16}
                    mapId="DEMO_MAP_ID"
                    gestureHandling="cooperative"
                    internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
                    style={{ width: '100%', height: '100%' }}
                  >
                    <AdvancedMarker
                      position={position}
                      title={settings.cafeName}
                      onClick={() => setInfoOpen(true)}
                    >
                      <Pin
                        background="#1C1612"
                        borderColor="#FAF7F2"
                        glyphColor="#DFB88A"
                      />
                    </AdvancedMarker>
                    {infoOpen && (
                      <InfoWindow
                        position={position}
                        pixelOffset={[0, -34]}
                        onCloseClick={() => setInfoOpen(false)}
                      >
                        <div className="p-1 text-[#1C1612] max-w-[220px]">
                          <p className="font-semibold text-sm">{settings.cafeName}</p>
                          <p className="text-xs text-[#5A4B3E] mt-0.5">{fullAddress}</p>
                        </div>
                      </InfoWindow>
                    )}
                  </GoogleMap>
                </div>
              </APIProvider>
            ) : (
              <div className="w-full h-[420px] lg:h-full flex flex-col items-center justify-center p-8 text-center bg-[#EAE1D4]">
                <MapPin className="w-9 h-9 text-[#875525] mb-3" />
                <p className="font-editorial text-2xl font-semibold text-[#1C1612]">
                  {settings.cafeName}
                </p>
                <p className="text-sm text-[#5A4B3E] mt-1 max-w-sm">{fullAddress}</p>
                <a
                  href={directionsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-5 inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#1C1612] text-[#FAF7F2] text-sm font-medium hover:bg-[#34251C] transition-colors"
                >
                  <span>View Directions on Google Maps</span>
                  <ExternalLink className="w-4 h-4" />
                </a>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
