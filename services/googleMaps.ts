/**
 * Pure browser location & link helpers (zero external APIs, zero billing).
 */

export function buildGoogleMapsPinUrl(lat: number, lng: number): string {
  return `https://www.google.com/maps/search/?api=1&query=${lat.toFixed(6)},${lng.toFixed(6)}`;
}

export function buildGoogleMapsSearchUrl(query: string): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

/**
 * Gets the user's current GPS / browser coordinates on mobile or laptop
 * using the built-in browser Geolocation API (no Google API calls).
 */
export function getCurrentBrowserPosition(): Promise<{ lat: number; lng: number }> {
  return new Promise((resolve, reject) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      reject(new Error('Location services are not supported by your browser.'));
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        resolve({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        });
      },
      (err) => {
        switch (err.code) {
          case err.PERMISSION_DENIED:
            reject(new Error('Location permission was denied. Please allow location access or choose an area below.'));
            break;
          case err.POSITION_UNAVAILABLE:
            reject(new Error('Your current position could not be determined. Please choose an area or enter your street.'));
            break;
          case err.TIMEOUT:
            reject(new Error('Location request timed out. Please try again or choose an area below.'));
            break;
          default:
            reject(new Error('Unable to read your location. Please choose an area or enter your street.'));
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 12000,
        maximumAge: 0,
      },
    );
  });
}
