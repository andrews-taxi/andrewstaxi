import React, { useState } from 'react';
import {
  MapPin,
  Navigation,
  MessageCircle,
  Calendar,
  User,
  LocateFixed,
  Loader2,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  Clock,
  ArrowLeftRight,
} from 'lucide-react';
import { PHONE_NUMBER_CLEAN, OTHER_ZONE_ID } from '../constants';
import { getGroupedZones, composeLocation, isOtherZone } from '../pricing';
import type { ZoneId } from '../types';
import {
  getCurrentBrowserPosition,
  buildGoogleMapsPinUrl,
  buildGoogleMapsSearchUrl,
} from '../services/googleMaps';

const GROUPED_ZONES = getGroupedZones();

type LocationTarget = 'pickup' | 'dropoff';

interface GpsCoordinates {
  lat: number;
  lng: number;
}

interface LocationFieldProps {
  id: string;
  label: string;
  zone: ZoneId | '';
  detail: string;
  coords: GpsCoordinates | null;
  locating: boolean;
  error?: string;
  placeholder: string;
  icon: React.ReactNode;
  onZoneChange: (zone: ZoneId | '') => void;
  onDetailChange: (detail: string) => void;
  onLocateMe: () => void;
  onClearCoords: () => void;
}

const formatDateLocal = (date: Date): string => {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
};

const formatTimeLocal = (date: Date): string => {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

const formatDisplayDateTime = (dateStr: string, timeStr: string): string => {
  if (!dateStr || !timeStr) return 'Not set';
  const parsed = new Date(`${dateStr}T${timeStr}`);
  if (Number.isNaN(parsed.getTime())) return `${dateStr} ${timeStr}`;
  return parsed.toLocaleString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
};

const LocationField: React.FC<LocationFieldProps> = ({
  id,
  label,
  zone,
  detail,
  coords,
  locating,
  error,
  placeholder,
  icon,
  onZoneChange,
  onDetailChange,
  onLocateMe,
  onClearCoords,
}) => {
  const hasLocation = Boolean(coords || (zone && (!isOtherZone(zone) || detail.trim().length > 0)) || detail.trim().length > 0);

  return (
    <div>
      <div className="flex items-center justify-between mb-1.5">
        <label htmlFor={id} className="block text-sm font-semibold text-gray-700">
          {label} <span className="text-red-500">*</span>
        </label>
        {coords ? (
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
            <CheckCircle2 className="w-3.5 h-3.5" />
            GPS Pinned
          </span>
        ) : hasLocation ? (
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
            <CheckCircle2 className="w-3.5 h-3.5" />
            Selected
          </span>
        ) : (
          <span className="text-xs text-gray-400">Area or Locate Me</span>
        )}
      </div>

      <div className="relative">
        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
          {icon}
        </div>
        <select
          id={id}
          value={zone}
          onChange={(e) => onZoneChange(e.target.value)}
          className={`block w-full pl-10 pr-3 py-3 border rounded-lg focus:ring-2 focus:ring-taxi-yellow focus:border-taxi-yellow text-sm bg-white appearance-none ${
            error ? 'border-red-400 bg-red-50/40' : 'border-gray-300'
          }`}
        >
          <option value="">{placeholder}</option>
          {GROUPED_ZONES.map((group) => (
            <optgroup key={group.name} label={group.name}>
              {group.zones.map((z) => (
                <option key={z.id} value={z.id}>
                  {z.label}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
      </div>

      <input
        type="text"
        value={detail}
        onChange={(e) => onDetailChange(e.target.value)}
        placeholder={isOtherZone(zone) ? 'Enter town, street, or landmark *' : 'Street / building / landmark (optional)'}
        className="mt-2 block w-full px-3 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-taxi-yellow focus:border-taxi-yellow text-sm"
      />

      <div className="mt-2 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={onLocateMe}
          disabled={locating}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-taxi-dark text-white hover:bg-gray-800 transition-colors disabled:opacity-60"
        >
          {locating ? <Loader2 className="w-3.5 h-3.5 animate-spin text-taxi-yellow" /> : <LocateFixed className="w-3.5 h-3.5 text-taxi-yellow" />}
          {locating ? 'Locating...' : 'Locate Me'}
        </button>

        {coords && (
          <>
            <a
              href={buildGoogleMapsPinUrl(coords.lat, coords.lng)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-gray-600 hover:text-gray-900 underline"
            >
              Preview Pin <ExternalLink className="w-3 h-3" />
            </a>
            <button
              type="button"
              onClick={onClearCoords}
              className="text-xs text-gray-400 hover:text-gray-600 underline"
            >
              Clear GPS
            </button>
          </>
        )}
      </div>

      {error && (
        <p className="mt-1.5 text-xs font-medium text-red-600 flex items-center gap-1">
          <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
          {error}
        </p>
      )}
    </div>
  );
};

export const FareEstimator: React.FC = () => {
  const [clientName, setClientName] = useState('');
  const [pickupZone, setPickupZone] = useState<ZoneId | ''>('');
  const [pickupDetail, setPickupDetail] = useState('');
  const [pickupCoords, setPickupCoords] = useState<GpsCoordinates | null>(null);
  const [dropoffZone, setDropoffZone] = useState<ZoneId | ''>('');
  const [dropoffDetail, setDropoffDetail] = useState('');
  const [dropoffCoords, setDropoffCoords] = useState<GpsCoordinates | null>(null);
  const [pickupDate, setPickupDate] = useState(() => formatDateLocal(new Date()));
  const [pickupTime, setPickupTime] = useState('');
  const [selectedSchedulePreset, setSelectedSchedulePreset] = useState<string | null>(null);
  const [notes, setNotes] = useState('');

  const [locatingTarget, setLocatingTarget] = useState<LocationTarget | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const clearError = (key: string) => {
    setFieldErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const handleLocateMe = async (target: LocationTarget) => {
    setLocatingTarget(target);
    try {
      const coords = await getCurrentBrowserPosition();
      const gpsLabel = `My Current Location (${coords.lat.toFixed(5)}, ${coords.lng.toFixed(5)})`;

      if (target === 'pickup') {
        setPickupCoords(coords);
        if (!pickupZone) setPickupZone(OTHER_ZONE_ID);
        if (!pickupDetail.trim()) setPickupDetail(gpsLabel);
        clearError('pickup');
      } else {
        setDropoffCoords(coords);
        if (!dropoffZone) setDropoffZone(OTHER_ZONE_ID);
        if (!dropoffDetail.trim()) setDropoffDetail(gpsLabel);
        clearError('dropoff');
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to detect your location.';
      setFieldErrors((prev) => ({ ...prev, [target]: message }));
    } finally {
      setLocatingTarget(null);
    }
  };

  const applySchedulePreset = (presetId: string, targetDate: Date) => {
    setPickupDate(formatDateLocal(targetDate));
    setPickupTime(formatTimeLocal(targetDate));
    setSelectedSchedulePreset(presetId);
    clearError('dateTime');
  };

  const handlePresetMinutes = (presetId: string, minutesFromNow: number) => {
    applySchedulePreset(presetId, new Date(Date.now() + minutesFromNow * 60 * 1000));
  };

  const handlePresetTomorrowMorning = () => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(9, 0, 0, 0);
    applySchedulePreset('tomorrow-9am', tomorrow);
  };

  const isLocationProvided = (zone: ZoneId | '', detail: string, coords: GpsCoordinates | null): boolean => {
    if (coords) return true;
    if (zone && !isOtherZone(zone)) return true;
    return detail.trim().length > 0;
  };

  const validateForm = (): boolean => {
    const errors: Record<string, string> = {};

    if (!clientName.trim()) {
      errors.clientName = 'Client name is required.';
    }

    if (!isLocationProvided(pickupZone, pickupDetail, pickupCoords)) {
      errors.pickup = 'Please choose a pickup area, enter a street, or tap Locate Me.';
    }

    if (!isLocationProvided(dropoffZone, dropoffDetail, dropoffCoords)) {
      errors.dropoff = 'Please choose a drop-off area, enter a street, or tap Locate Me.';
    }

    if (!pickupDate || !pickupTime) {
      errors.dateTime = 'Please choose a pickup date and time (or tap a quick preset like ASAP).';
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const buildLocationLabelAndLink = (
    zone: ZoneId | '',
    detail: string,
    coords: GpsCoordinates | null,
  ): { title: string; link: string } => {
    const title = isOtherZone(zone) && detail.trim()
      ? detail.trim()
      : composeLocation(zone || undefined, detail);

    if (coords) {
      return {
        title,
        link: buildGoogleMapsPinUrl(coords.lat, coords.lng),
      };
    }

    return {
      title,
      link: buildGoogleMapsSearchUrl(`${title}, Lebanon`),
    };
  };

  const buildWhatsAppBookingMessage = (): string => {
    const pickup = buildLocationLabelAndLink(pickupZone, pickupDetail, pickupCoords);
    const dropoff = buildLocationLabelAndLink(dropoffZone, dropoffDetail, dropoffCoords);
    const formattedWhen = formatDisplayDateTime(pickupDate, pickupTime);

    const lines = [
      '*NEW TAXI BOOKING REQUEST*',
      '',
      `👤 *Client Name:* ${clientName.trim()}`,
      `📅 *Date & Time:* ${formattedWhen}`,
      '',
      `📍 *Pickup — ${pickup.title}:*`,
      pickup.link,
      '',
      `🏁 *Drop-off — ${dropoff.title}:*`,
      dropoff.link,
      '',
      '💰 *Price:* Price on request',
    ];

    if (notes.trim()) {
      lines.push('');
      lines.push(`📝 *Notes:* ${notes.trim()}`);
    }

    return lines.join('\n');
  };

  const handleBookWhatsApp = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;
    const message = buildWhatsAppBookingMessage();
    window.open(`https://wa.me/${PHONE_NUMBER_CLEAN}?text=${encodeURIComponent(message)}`, '_blank', 'noopener,noreferrer');
  };

  const handleSwapLocations = () => {
    setPickupZone(dropoffZone);
    setDropoffZone(pickupZone);
    setPickupDetail(dropoffDetail);
    setDropoffDetail(pickupDetail);
    setPickupCoords(dropoffCoords);
    setDropoffCoords(pickupCoords);
    setFieldErrors((prev) => {
      const next = { ...prev };
      delete next.pickup;
      delete next.dropoff;
      return next;
    });
  };

  const todayDateStr = formatDateLocal(new Date());
  const hasScheduleSelected = Boolean(pickupDate && pickupTime);
  const errorCount = Object.keys(fieldErrors).length;

  return (
    <section id="fare-estimator" className="py-12 md:py-16 border-t border-gray-200/50 scroll-mt-24">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-taxi-yellow text-taxi-dark rounded-full font-bold text-xs tracking-wider uppercase mb-3">
            <MessageCircle className="w-4 h-4" />
            Quick Ride Request
          </div>
          <h2 className="text-3xl font-extrabold text-gray-900">Request Your Fare & Book</h2>
          <p className="mt-2 text-gray-600">
            Choose your Pickup & Drop-off locations and send your ride request directly to WhatsApp for an instant quote.
          </p>
        </div>

        <form onSubmit={handleBookWhatsApp} noValidate className="bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden">
          <div className="p-6 md:p-8 space-y-6">
            {/* Client Name */}
            <div>
              <label htmlFor="client-name" className="block text-sm font-semibold text-gray-700 mb-1.5">
                Client Name <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <User className="h-5 w-5 text-gray-400" />
                </div>
                <input
                  id="client-name"
                  type="text"
                  required
                  value={clientName}
                  onChange={(e) => { setClientName(e.target.value); clearError('clientName'); }}
                  placeholder="Enter your full name"
                  className={`block w-full pl-10 pr-3 py-3 border rounded-lg focus:ring-2 focus:ring-taxi-yellow focus:border-taxi-yellow text-sm ${
                    fieldErrors.clientName ? 'border-red-400 bg-red-50/40' : 'border-gray-300'
                  }`}
                />
              </div>
              {fieldErrors.clientName && (
                <p className="mt-1.5 text-xs font-medium text-red-600 flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5" /> {fieldErrors.clientName}
                </p>
              )}
            </div>

            {/* Pickup & Drop-off Locations */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500">
                  Route Locations
                </h3>
                {(pickupZone || dropoffZone || pickupDetail || dropoffDetail || pickupCoords || dropoffCoords) && (
                  <button
                    type="button"
                    onClick={handleSwapLocations}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-700 hover:text-taxi-dark bg-gray-100 hover:bg-taxi-yellow/30 px-2.5 py-1 rounded-lg transition-colors"
                  >
                    <ArrowLeftRight className="w-3.5 h-3.5" />
                    Swap Pickup & Drop-off
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <LocationField
                  id="pickup-location"
                  label="Pickup Point"
                  zone={pickupZone}
                  detail={pickupDetail}
                  coords={pickupCoords}
                  locating={locatingTarget === 'pickup'}
                  error={fieldErrors.pickup}
                  placeholder="Select pickup area..."
                  icon={<MapPin className="h-5 w-5 text-emerald-600" />}
                  onZoneChange={(z) => { setPickupZone(z); clearError('pickup'); }}
                  onDetailChange={(d) => { setPickupDetail(d); clearError('pickup'); }}
                  onLocateMe={() => handleLocateMe('pickup')}
                  onClearCoords={() => setPickupCoords(null)}
                />

                <LocationField
                  id="dropoff-location"
                  label="Drop-off Point"
                  zone={dropoffZone}
                  detail={dropoffDetail}
                  coords={dropoffCoords}
                  locating={locatingTarget === 'dropoff'}
                  error={fieldErrors.dropoff}
                  placeholder="Select destination area..."
                  icon={<Navigation className="h-5 w-5 text-red-500" />}
                  onZoneChange={(z) => { setDropoffZone(z); clearError('dropoff'); }}
                  onDetailChange={(d) => { setDropoffDetail(d); clearError('dropoff'); }}
                  onLocateMe={() => handleLocateMe('dropoff')}
                  onClearCoords={() => setDropoffCoords(null)}
                />
              </div>
            </div>

            {/* Spacious Date & Time Picker */}
            <div className="pt-2 border-t border-gray-100">
              <div className="bg-gray-50/80 border border-gray-200 rounded-xl p-4 sm:p-5">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <label className="text-sm font-semibold text-gray-800 flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-taxi-yellow" />
                    Pickup Date & Time <span className="text-red-500">*</span>
                  </label>
                  {hasScheduleSelected && (
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-full">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {formatDisplayDateTime(pickupDate, pickupTime)}
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap gap-2 mb-4">
                  {[
                    { id: 'asap', label: 'ASAP (~10 min)', action: () => handlePresetMinutes('asap', 10) },
                    { id: '30m', label: 'In 30 min', action: () => handlePresetMinutes('30m', 30) },
                    { id: '1h', label: 'In 1 hour', action: () => handlePresetMinutes('1h', 60) },
                    { id: 'tomorrow-9am', label: 'Tomorrow 9:00 AM', action: handlePresetTomorrowMorning },
                  ].map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={preset.action}
                      className={`px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold border transition-all ${
                        selectedSchedulePreset === preset.id
                          ? 'bg-taxi-dark text-taxi-yellow border-taxi-dark shadow-sm'
                          : 'bg-white text-gray-700 border-gray-300 hover:border-taxi-yellow hover:bg-amber-50'
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="pickup-date" className="block text-xs font-semibold uppercase tracking-wide text-gray-600 mb-1.5">
                      Date
                    </label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                        <Calendar className="h-5 w-5 text-gray-400" />
                      </div>
                      <input
                        id="pickup-date"
                        type="date"
                        required
                        min={todayDateStr}
                        value={pickupDate}
                        onChange={(e) => {
                          setPickupDate(e.target.value);
                          setSelectedSchedulePreset(null);
                          clearError('dateTime');
                        }}
                        className={`block w-full pl-11 pr-4 py-3.5 border rounded-xl bg-white focus:ring-2 focus:ring-taxi-yellow focus:border-taxi-yellow text-base font-medium ${
                          fieldErrors.dateTime && !pickupDate ? 'border-red-400 bg-red-50/40' : 'border-gray-300'
                        }`}
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="pickup-time" className="block text-xs font-semibold uppercase tracking-wide text-gray-600 mb-1.5">
                      Time
                    </label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                        <Clock className="h-5 w-5 text-gray-400" />
                      </div>
                      <input
                        id="pickup-time"
                        type="time"
                        required
                        value={pickupTime}
                        onChange={(e) => {
                          setPickupTime(e.target.value);
                          setSelectedSchedulePreset(null);
                          clearError('dateTime');
                        }}
                        className={`block w-full pl-11 pr-4 py-3.5 border rounded-xl bg-white focus:ring-2 focus:ring-taxi-yellow focus:border-taxi-yellow text-base font-medium ${
                          fieldErrors.dateTime && !pickupTime ? 'border-red-400 bg-red-50/40' : 'border-gray-300'
                        }`}
                      />
                    </div>
                  </div>
                </div>

                {fieldErrors.dateTime && (
                  <p className="mt-2.5 text-xs font-medium text-red-600 flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5" /> {fieldErrors.dateTime}
                  </p>
                )}
              </div>
            </div>

            {errorCount > 0 && (
              <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs sm:text-sm text-red-700 font-medium flex items-center gap-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                Please complete all required fields marked with * above before sending.
              </div>
            )}

            {/* Optional Notes */}
            <div>
              <label htmlFor="ride-notes" className="block text-sm font-semibold text-gray-700 mb-1.5">
                Additional Notes (Optional)
              </label>
              <input
                id="ride-notes"
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Flight number, luggage count, building gate, extra stop..."
                className="block w-full px-3.5 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-taxi-yellow focus:border-taxi-yellow text-sm"
              />
            </div>

            <button
              type="submit"
              className="w-full bg-[#25D366] hover:bg-[#20bd5a] text-white font-bold py-4 rounded-xl shadow-lg transition-all flex items-center justify-center gap-2"
            >
              <MessageCircle className="w-6 h-6" />
              Get Price & Book on WhatsApp
            </button>
          </div>
        </form>

        <p className="text-center text-xs text-gray-500 mt-6">
          *Send your trip details and we will confirm the exact price right away on WhatsApp.
        </p>
      </div>
    </section>
  );
};
