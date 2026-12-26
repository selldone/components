const WEEKDAYS = [
  "Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday",
];

export function getServiceQuantityLimit(product, offer, remaining) {
  return Math.floor(Math.min(product.quantity, offer?.quantity ?? Infinity,
    product.limit_max || Infinity, remaining ?? Infinity));
}

export function getServiceTimezone(outputs) {
  if (typeof outputs?.timezone !== "string" || !outputs.timezone || /^[+-]/.test(outputs.timezone)) return null;
  try {
    new Intl.DateTimeFormat("en", { timeZone: outputs.timezone }).format();
    return outputs.timezone;
  } catch {
    return null;
  }
}

export function getAppointmentDate(value) {
  if (value instanceof Date) {
    if (!Number.isFinite(value.getTime())) return null;
    return `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, "0")}-${String(value.getDate()).padStart(2, "0")}`;
  }
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = new Date(`${value}T12:00:00Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value ? value : null;
}

export function getServiceClock(timezone, now = Date.now()) {
  const parts = Object.fromEntries(new Intl.DateTimeFormat("en-CA", {
    timeZone: timezone, year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", hourCycle: "h23",
  }).formatToParts(now).map(({ type, value }) => [type, value]));
  return { date: `${parts.year}-${parts.month}-${parts.day}`, hour: Number(parts.hour) };
}

// Calendar controls use decimal hours, while the cart protocol stores integer clock parts.
export function appointmentSlots(hours, duration = 60) {
  if (!Array.isArray(hours) || ![15, 20, 30, 45, 60].includes(duration)) return [];
  const slots = [];
  let next = 0;
  for (let hour = 0; hour < 24; hour++) {
    const end = (hour + 1) * 60;
    if (!hours.includes(hour || 24)) {
      next = end;
      continue;
    }
    while (next + duration <= end) {
      slots.push((Math.floor(next / 60) || 24) + (next % 60) / 60);
      next += duration;
    }
  }
  return slots;
}

export function getAppointmentHours(outputs, date, now = Date.now()) {
  const timezone = getServiceTimezone(outputs);
  date = getAppointmentDate(date);
  if (!timezone || !date) return [];
  if (Array.isArray(outputs.disabled) && outputs.disabled.some((value) =>
    getAppointmentDate(typeof value === "string" ? value.slice(0, 10) : value) === date,
  )) return [];
  const clock = getServiceClock(timezone, now);
  if (date < clock.date) return [];
  if (outputs.max_days_ahead != null && Date.parse(date) - Date.parse(clock.date) > outputs.max_days_ahead * 86400000) return [];
  const weekday = WEEKDAYS[new Date(`${date}T12:00:00Z`).getUTCDay()];
  const hours = outputs.days?.[weekday];
  if (!Array.isArray(hours)) return [];
  const resolve = appointmentClock(date, timezone);
  return appointmentSlots(hours, outputs.slot_minutes).filter((slot) => {
    const instant = resolve(slot, outputs.slot_minutes ?? 60);
    return instant !== null && instant > now && instant >= now + (outputs.min_notice_minutes ?? 0) * 60000;
  });
}

/** Resolve the provider's civil day once. Never guess which side of a DST overlap the provider meant. */
export function appointmentClock(date, timezone) {
  if (!getAppointmentDate(date) || !getServiceTimezone({ timezone })) return () => null;
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: timezone, year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  });
  const localParts = (instant) => Object.fromEntries(formatter.formatToParts(instant)
    .map(({ type, value }) => [type, value]));
  const noon = Date.parse(`${date}T12:00:00Z`);
  const offsets = new Set([-86400000, 0, 86400000].map((delta) => {
    const instant = noon + delta;
    const local = localParts(instant);
    return Date.UTC(Number(local.year), Number(local.month) - 1, Number(local.day), Number(local.hour), Number(local.minute)) - instant;
  }));
  return (slot, duration = 1) => {
    if (!Number.isFinite(slot) || slot < 1 || slot >= 25) return null;
    const hour = Math.floor(slot) % 24;
    const minute = Math.round(slot * 60) % 60;
    const wallTime = Date.parse(date) + (hour * 60 + minute) * 60000;
    const matches = [...offsets].map((offset) => wallTime - offset).filter((instant) => {
      const local = localParts(instant);
      return `${local.year}-${local.month}-${local.day}` === date && Number(local.hour) === hour && Number(local.minute) === minute;
    });
    if (matches.length !== 1) return null;
    if (offsets.size === 1) return matches[0];
    // Keep a slot ending exactly at a clock change, but skip any that cross it.
    const elapsed = duration - 1;
    const last = localParts(matches[0] + elapsed * 60000);
    return Number(last.hour) * 60 + Number(last.minute) === hour * 60 + minute + elapsed ? matches[0] : null;
  };
}

/** Request-only appointments have no UTC reservation yet. */
export function appointmentInstant(request, timezone) {
  if (!Number.isInteger(request?.hour) || request.hour < 1 || request.hour > 24) return null;
  const minute = request.minute ?? 0;
  if (!Number.isInteger(minute) || minute < 0 || minute > 59) return null;
  return appointmentClock(request.date, timezone)(request.hour + minute / 60);
}

export function appointmentOffsetFormatter(timeZone, locale) {
  const offset = new Intl.DateTimeFormat(locale, { timeZone, timeZoneName: "shortOffset" });
  return time => offset.formatToParts(time).find(part => part.type === "timeZoneName")?.value;
}

/** Show both UTC offsets when a clock change would make the local end ambiguous. */
export function appointmentRange(start, end, timeZone, locale) {
  const format = new Intl.DateTimeFormat(locale, {
    timeZone, year: "numeric", month: "short", day: "numeric",
    hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  });
  if (!end || end <= start) return format.format(start);
  const zone = appointmentOffsetFormatter(timeZone, locale);
  if (zone(start) !== zone(end)) {
    return `${format.format(start)} ${zone(start)} – ${format.format(end)} ${zone(end)}`;
  }
  return format.formatRange(start, end);
}

/** A local calendar export contains only the time and a generic localized appointment label. */
export function appointmentCalendar(start: Date, end: Date, label: string, timeZone: string, locale: string, itemId?: number) {
  const stamp = (value: Date) => value.toISOString().replace(/[-:]/g, "").replace(/\.\d+Z$/, "Z");
  const uid = /^[1-9]\d{0,19}$/.test(String(itemId)) ? "appointment-" + itemId : crypto.randomUUID();
  const lines = [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Selldone//Appointment//EN",
    "BEGIN:VEVENT", "UID:" + uid + "@selldone.com",
    "DTSTAMP:" + stamp(new Date()), "DTSTART:" + stamp(start), "DTEND:" + stamp(end),
  ];
  // Fold UTF-8 lines at 75 octets without splitting a character.
  const encoder = new TextEncoder();
  const text = (name: string, value: string) => {
    let line = name + ":";
    for (const character of value.replace(/[\u0000-\u001f\u007f]+/g, " ").replace(/[\\,;]/g, "\\$&")) {
      if (encoder.encode(line + character).length > 75) {
        lines.push(line);
        line = " ";
      }
      line += character;
    }
    lines.push(line);
  };
  text("SUMMARY", label);
  lines.push("BEGIN:VALARM", "TRIGGER:-PT15M", "ACTION:DISPLAY");
  text("DESCRIPTION", label + " · " + appointmentRange(start, end, timeZone, locale) + " · " + timeZone);
  return [...lines, "END:VALARM", "END:VEVENT", "END:VCALENDAR", ""].join("\r\n");
}

/** Whether the requested local time is over; the server refuses such a request at checkout. */
export function isAppointmentPast(appointment, timezone, now = Date.now()) {
  const date = getAppointmentDate(appointment?.date);
  if (!timezone || !date || !Number.isInteger(appointment.hour)) return false;
  const clock = getServiceClock(timezone, now);
  // Native hour 24 is midnight at the start of the selected date.
  const minute = Number(new Intl.DateTimeFormat("en", { timeZone: timezone, minute: "numeric" }).format(now));
  return date < clock.date || (date === clock.date && (appointment.hour % 24) * 60 + (appointment.minute ?? 0) <= clock.hour * 60 + minute);
}

export function formatAppointmentRequest(appointment, locale) {
  const date = getAppointmentDate(appointment?.date);
  const hour = appointment?.hour;
  if (!date || !Number.isInteger(hour) || hour < 1 || hour > 24) return null;
  // Native hour 24 is midnight on the selected date, not the following date.
  const minute = appointment.minute ?? 0;
  if (!Number.isInteger(minute) || minute < 0 || minute > 59) return null;
  const instant = new Date(Date.parse(date) + ((hour % 24) * 60 + minute) * 60000);
  return new Intl.DateTimeFormat(locale, {
    timeZone: "UTC", year: "numeric", month: "short", day: "numeric",
    hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  }).format(instant);
}
