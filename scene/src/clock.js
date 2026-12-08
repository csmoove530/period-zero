/**
 * Time of day for San Francisco (contract v2, STUB: P0-02 hardens it).
 *
 * Pure: takes SF civil time as numbers and returns world.clock. The host
 * (src/host.js) reads the wall clock; modules never do.
 * Sun geometry: NOAA solar equations at 37.7749, -122.4194.
 */
export const SF = Object.freeze({ latitude: 37.7749, longitude: -122.4194, tz: 'America/Los_Angeles' });

const RAD = Math.PI / 180;
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const smooth = (a, b, x) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const bump = (a, peak, b, x) => (x <= peak ? smooth(a, peak, x) : 1 - smooth(peak, b, x));

export function sunPosition(hourDecimal, dayOfYear, utcOffset, lat = SF.latitude, lon = SF.longitude) {
  const gamma = (2 * Math.PI / 365) * (dayOfYear - 1 + (hourDecimal - 12) / 24);
  const eqtime = 229.18 * (0.000075 + 0.001868 * Math.cos(gamma) - 0.032077 * Math.sin(gamma)
    - 0.014615 * Math.cos(2 * gamma) - 0.040849 * Math.sin(2 * gamma));
  const decl = 0.006918 - 0.399912 * Math.cos(gamma) + 0.070257 * Math.sin(gamma)
    - 0.006758 * Math.cos(2 * gamma) + 0.000907 * Math.sin(2 * gamma)
    - 0.002697 * Math.cos(3 * gamma) + 0.00148 * Math.sin(3 * gamma);
  const timeOffset = eqtime + 4 * lon - 60 * utcOffset;
  const tst = hourDecimal * 60 + timeOffset;
  const ha = (tst / 4 - 180) * RAD;
  const latR = lat * RAD;
  const sinAlt = Math.sin(latR) * Math.sin(decl) + Math.cos(latR) * Math.cos(decl) * Math.cos(ha);
  const altitudeDeg = Math.asin(Math.max(-1, Math.min(1, sinAlt))) / RAD;
  // Azimuth from north, clockwise.
  const az = Math.atan2(Math.sin(ha), Math.cos(ha) * Math.sin(latR) - Math.tan(decl) * Math.cos(latR)) / RAD + 180;
  return { altitudeDeg, azimuthDeg: ((az % 360) + 360) % 360 };
}

/**
 * @param {{hour?:number, minute?:number, second?:number, dayOfYear?:number, utcOffset?:number}} local
 *   SF civil time. dayOfYear 1..366. utcOffset is -8 (PST) or -7 (PDT).
 */
export function clockFromLocal(local = {}) {
  const hour = Number.isFinite(local.hour) ? local.hour : 12;
  const minute = Number.isFinite(local.minute) ? local.minute : 0;
  const second = Number.isFinite(local.second) ? local.second : 0;
  const dayOfYear = Number.isFinite(local.dayOfYear) ? local.dayOfYear : 332;
  const utcOffset = Number.isFinite(local.utcOffset) ? local.utcOffset : -8;
  const secondsOfDay = (((hour * 3600 + minute * 60 + second) % 86400) + 86400) % 86400;
  const h = secondsOfDay / 3600;
  const sun = sunPosition(h, dayOfYear, utcOffset);
  const alt = sun.altitudeDeg;
  // STUB moon: opposite the sun, half lit. P0-02 replaces this with real geometry.
  const moon = { altitudeDeg: -alt, azimuthDeg: (sun.azimuthDeg + 180) % 360, illumination: 0.5 };
  return {
    tz: SF.tz,
    hour: Math.floor(h),
    minute: Math.floor((h % 1) * 60),
    second: Math.floor(secondsOfDay % 60),
    dayOfYear,
    utcOffset,
    secondsOfDay,
    dayFraction: secondsOfDay / 86400,
    sun,
    moon,
    daylight: smooth(-6, 6, alt),
    golden: bump(-4, 3, 14, alt),
    blue: bump(-14, -6, -1, alt),
    twilight: bump(-18, -8, 2, alt),
    night: 1 - smooth(-18, -6, alt),
  };
}

/** Add elapsed seconds (already scaled by speed) to a civil-time input. */
export function advanceLocal(local = {}, seconds = 0) {
  const base = (Number(local.hour) || 0) * 3600 + (Number(local.minute) || 0) * 60 + (Number(local.second) || 0);
  const total = base + seconds;
  const dayShift = Math.floor(total / 86400);
  const sod = ((total % 86400) + 86400) % 86400;
  return {
    ...local,
    hour: Math.floor(sod / 3600),
    minute: Math.floor((sod % 3600) / 60),
    second: sod % 60,
    dayOfYear: ((((Number(local.dayOfYear) || 332) - 1 + dayShift) % 365) + 365) % 365 + 1,
  };
}
