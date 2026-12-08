export const DEFAULT_LOCATION = {
  name: 'San Francisco, CA',
  latitude: 37.7749,
  longitude: -122.4194,
};

export function normalizeWeather(raw, fallback) {
  const src = raw && typeof raw === 'object' ? raw : fallback;
  if (!src) throw new Error('Weather value missing');
  const weather = {
    location: String(src.location || DEFAULT_LOCATION.name),
    latitude: numberIn(src.latitude, -90, 90, DEFAULT_LOCATION.latitude),
    longitude: numberIn(src.longitude, -180, 180, DEFAULT_LOCATION.longitude),
    temperatureC: numberIn(src.temperatureC, -80, 60, 14),
    cloudCover: unit(src.cloudCover, 0.5),
    humidity: unit(src.humidity, 0.6),
    windSpeedMps: numberIn(src.windSpeedMps, 0, 80, 2),
    isDay: src.isDay ? 1 : 0,
    weatherCode: Math.round(numberIn(src.weatherCode, 0, 99, 1)),
    observedAt: src.observedAt ? String(src.observedAt) : null,
  };
  return weather;
}

export function weatherFingerprint(weather) {
  return [
    weather.temperatureC.toFixed(2),
    weather.cloudCover.toFixed(4),
    weather.humidity.toFixed(4),
    weather.windSpeedMps.toFixed(3),
    weather.isDay,
    weather.weatherCode,
  ].join('|');
}

function unit(value, fallback) {
  return numberIn(value, 0, 1, fallback);
}

function numberIn(value, min, max, fallback) {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}
