// Read-only views of a service order, shared by its Schedule, Details & pricing and Progress cards.
import { ServiceTypes } from "@selldone/core-js/enums/product/ServiceTypes";
import { isHourlyRental, isRental, localRentalEnd, parseServerTime, zonedParts, type LocalEnd } from "../../../../storefront/product/service/service-rental";
import { getAppointmentDate, getServiceTimezone } from "../../../../storefront/product/service/service-appointment";

type Item = Record<string, any>;
type Order = Record<string, any>;

const DAY = 86400000;
const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

/** A wall-clock moment in the service's own time zone: days since 1970 and the hour, with minutes as a fraction. */
export type Moment = { day: number; hour: number | null };
export type ScheduleState = "pending" | "confirmed" | "held" | "released" | "ask";
export type ScheduleEntry = {
  item: Item;
  state: ScheduleState;
  zone: string;
  from: Moment | null;
  to: Moment | null;
  /** Weekly hours the customer would like, when they did not ask for one date. */
  weekly: { weekday: number; hours: number[] }[];
};

export const dayIndex = (date: string) => Math.round(Date.parse(date.slice(0, 10) + "T00:00:00Z") / DAY);
/** For `Intl` with `timeZone: "UTC"`, so the wall clock is printed as it is. */
export const momentDate = (moment: Moment) => new Date(moment.day * DAY + (moment.hour ?? 0) * 3600000);
export const weekdayOf = (day: number) => (day + 4) % 7;
export const dayString = (day: number) => new Date(day * DAY).toISOString().slice(0, 10);
const position = (moment: Moment) => moment.day + (moment.hour ?? 0) / 24;

export function serviceForm(item: Item): string[] {
  return ServiceTypes[item.product?.outputs?.type as keyof typeof ServiceTypes]?.form ?? [];
}

/** For an open quote the catalog amount is only an editor default, not an agreed price. */
export function servicePrice(item: Item, order?: Order): number | null {
  if (item.service_item?.price != null) return Number(item.service_item.price);
  if (order?.status === "Reserved" && item.product?.pricing !== "FIX" &&
    (item.product?.pricing || !Number(order.price))) return null;
  return item.price > 0 ? item.price * item.count - (item.offer_amount || 0) : null;
}

export function serviceZone(item: Item): string {
  return getServiceTimezone(item.service_reservation) || getServiceTimezone(item.preferences?.appointment) || getServiceTimezone(item.product?.outputs) ||
    Intl.DateTimeFormat().resolvedOptions().timeZone;
}

export function localMoment(date: Date | null, zone: string): Moment | null {
  if (!date) return null;
  const local = zonedParts(date, zone);
  return { day: dayIndex(local.day), hour: local.hour + local.minute / 60 };
}

/** The instant of a wall-clock moment in a time zone. */
export function momentInstant(moment: Moment, zone: string): Date {
  const wall = momentDate(moment).getTime();
  const offset = (instant: number) => momentDate(localMoment(new Date(instant), zone)!).getTime() - instant;
  // The offset is read again at the result, for moments next to a clock change.
  return new Date(wall - offset(wall - offset(wall)));
}

/** The set start and end of a service, or nulls while no time is set. */
export function serviceTimes(item: Item): { start: Date | null; end: Date | null } {
  const service = item.service_item;
  const reservation = item.service_reservation;
  const visit = serviceForm(item).includes("reserve");
  return {
    start: parseServerTime(visit ? service?.reserved_at : service?.start_at) ?? parseServerTime(reservation?.requested_start_at),
    // Only a reservation knows how long a visit takes.
    end: (visit ? null : parseServerTime(service?.end_at)) ?? parseServerTime(reservation?.requested_end_at),
  };
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━ Schedule ━━━━━━━━━━━━━━━━━━━━━━━━━━━━

/** Only saved instants can be compared. A weekly preference has no offset until a date is agreed. */
export function serviceLocalTimes(item: Item, locale: string, operatorZone = Intl.DateTimeFormat().resolvedOptions().timeZone) {
  const { start, end } = serviceTimes(item);
  if (!start) return [];
  const customerZone = item.service_reservation?.customer_timezone ?? item.preferences?.appointment?.customer_timezone;
  return [operatorZone, customerZone].flatMap((zone, index) => {
    if (!getServiceTimezone({ timezone: zone })) return [];
    const format = new Intl.DateTimeFormat(locale, { timeZone: zone, month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
    const time = end && end > start ? format.formatRange(start, end) : format.format(start);
    return [{ label: index ? "customer_time" : "your_time", zone, time }];
  });
}

/** The time the customer asked for: one moment, a period, or weekly hours. */
export function requestedTimes(item: Item, today: number): Pick<ScheduleEntry, "from" | "to" | "weekly"> {
  const { appointment, dates, times, days } = item.preferences ?? {};
  const { checkin, checkout } = item.product?.outputs ?? {};
  const clock = (value: any) => (value?.HH != null ? Number(value.HH) + Number(value.mm ?? 0) / 60 : null);
  // Native hour 24 is midnight at the start of the selected date.
  if (getAppointmentDate(appointment?.date))
    return { from: { day: dayIndex(appointment.date), hour: Number(appointment.hour) % 24 + (appointment.minute ?? 0) / 60 }, to: null, weekly: [] };
  if (dates?.[0])
    return {
      from: { day: dayIndex(dates[0]), hour: times?.[0] ?? clock(checkin) },
      to: dates[1] ? { day: dayIndex(dates[1]), hour: times?.[1] ?? clock(checkout) } : null,
      weekly: [],
    };
  const weekly = WEEKDAYS
    .map((name, weekday) => ({ weekday, hours: [...(days?.[name] ?? [])].map((hour) => Number(hour) % 24).sort((a, b) => a - b) }))
    .filter((row) => row.hours.length);
  // Drawn on the first matching day from today.
  const next = weekly
    .map((row) => ({ day: today + ((row.weekday - weekdayOf(today) + 7) % 7), hour: row.hours[0] }))
    .sort((a, b) => a.day - b.day)[0];
  return { from: next ?? null, to: null, weekly };
}

/** Every service with a reserved or set time, and every one that still waits for a time; decisions first, then by date. */
export function serviceSchedule(order: Order, now = Date.now()): ScheduleEntry[] {
  const canceled = order.status === "Canceled";
  const entries = (order.items ?? []).flatMap((item: Item): ScheduleEntry[] => {
    const form = serviceForm(item);
    const reservation = item.service_reservation;
    if (!reservation && !form.includes("reserve") && !form.includes("booking")) return [];
    const zone = serviceZone(item);
    const { start, end } = serviceTimes(item);
    if (start) {
      const state = reservation?.status ?? (canceled ? "released" : "confirmed");
      return [{ item, state, zone, from: localMoment(start, zone), to: localMoment(end, zone), weekly: [] }];
    }
    const asked = requestedTimes(item, localMoment(new Date(now), zone)!.day);
    // An on-demand service may never need a time; an appointment, stay or rental always does.
    if (!asked.from && item.product?.outputs?.type === "DEMAND") return [];
    return [{ item, state: "ask", zone, ...asked }];
  });
  const begins = (entry: ScheduleEntry) => (entry.from ? position(entry.from) : Infinity);
  return entries.sort((a: ScheduleEntry, b: ScheduleEntry) =>
    Number(b.state === "pending") - Number(a.state === "pending") || begins(a) - begins(b));
}

export const serviceLengthKeys = {
  nights: "global.service.cart.nights",
  days: "global.service.cart.days",
  hours: "global.service.rental.hours",
  minutes: "order_service.schedule.minutes",
} as const;

/** Nights of a stay, days of a rental, or the length of a visit to the minute. */
export function serviceLength(entry: Pick<ScheduleEntry, "item" | "from" | "to">): { unit: keyof typeof serviceLengthKeys; count: number } | null {
  if (!entry.from || !entry.to) return null;
  const outputs = entry.item.product?.outputs;
  const days = entry.to.day - entry.from.day;
  if (days > 0 && outputs?.type !== "APPOINTMENT" && !isHourlyRental(outputs)) return { unit: isRental(outputs) ? "days" : "nights", count: days };
  const minutes = Math.round((position(entry.to) - position(entry.from)) * 1440);
  if (!(minutes > 0)) return null;
  return minutes < 60 ? { unit: "minutes", count: minutes } : { unit: "hours", count: minutes / 60 };
}

export type DateColumn = { from: number; to: number; gap?: boolean };
const COLUMNS = 8;

/** Consecutive days, with one gap wherever days are skipped. */
function foldedDays(days: number[]): DateColumn[] {
  const columns: DateColumn[] = [];
  for (const day of days) {
    const previous = columns.at(-1);
    if (previous && day - previous.to > 1) columns.push({ from: previous.to + 1, to: day - 1, gap: true });
    columns.push({ from: day, to: day });
  }
  return columns;
}

/** The shared date line: consecutive days when they fit, folded gaps when dates are far apart, equal spans otherwise. */
export function dateColumns(entries: ScheduleEntry[], today: number): DateColumn[] {
  const spans = entries.filter((entry) => entry.from).map((entry) => [entry.from!.day, Math.max(entry.from!.day, entry.to?.day ?? 0)]);
  if (!spans.length) return [];
  let first = Math.min(...spans.map((span) => span[0]));
  const last = Math.max(...spans.map((span) => span[1]));
  const line = (start: number, length: number) => Array.from({ length }, (_, index) => ({ from: start + index, to: start + index }));
  if (last - first < COLUMNS) {
    if (today < first && last - today < COLUMNS) first = today;
    return line(first, COLUMNS);
  }
  const covered = [...new Set(spans.flatMap(([start, end]) => (end - start < COLUMNS ? line(start, end - start + 1).map((day) => day.from) : [])))].sort((a, b) => a - b);
  // Today keeps its own column between past and coming dates when there is room for it.
  const with_today = today > first && today < last ? foldedDays([...new Set([...covered, today])].sort((a, b) => a - b)) : [];
  const columns = with_today.length && with_today.length <= COLUMNS ? with_today : foldedDays(covered);
  if (columns.length <= COLUMNS && spans.every(([start, end]) => end - start < COLUMNS)) {
    while (columns.length < COLUMNS) columns.push({ from: columns.at(-1)!.to + 1, to: columns.at(-1)!.to + 1 });
    return columns;
  }
  const size = Math.ceil((last - first + 1) / COLUMNS);
  return Array.from({ length: COLUMNS }, (_, index) => ({ from: first + index * size, to: first + (index + 1) * size - 1 }));
}

/** Where an entry's bar sits on the date line, in percent of its width. */
export function dateBar(entry: ScheduleEntry, columns: DateColumn[]): { start: number; size: number } | null {
  if (!entry.from) return null;
  const at = (value: number, end = false) => {
    const index = columns.findIndex((column) => (end ? value > column.from && value <= column.to + 1 : value >= column.from && value < column.to + 1));
    return index < 0 ? null : index + (value - columns[index].from) / (columns[index].to - columns[index].from + 1);
  };
  let start = at(position(entry.from));
  if (start === null) return null;
  // A date without a clock time covers its whole day.
  const until = entry.to ? position(entry.to) + (entry.to.hour === null ? 1 : 0) : position(entry.from);
  let end = at(until, true) ?? start;
  if (end - start < 1) {
    // A short visit still fills its day, so its label stays readable.
    start = Math.floor(start) + 0.06;
    end = start + 0.88;
  }
  return { start: (start / columns.length) * 100, size: ((end - start) / columns.length) * 100 };
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━ Vendors ━━━━━━━━━━━━━━━━━━━━━━━━━━━━

/** The items under their vendor's order, the shop's own items last. A regular shop is one group without a vendor. */
export function vendorGroups<Row>(order: Order, rows: Row[], itemOf: (row: Row) => Item): { vendor_order: Order | null; rows: Row[] }[] {
  const vendor_orders: Order[] = order.vendor_orders ?? [];
  const of = (row: Row) => vendor_orders.find((vendor_order) => vendor_order.vendor_id === itemOf(row).vendor_id) ?? null;
  return [...vendor_orders, null]
    .map((vendor_order) => ({ vendor_order, rows: rows.filter((row) => of(row) === vendor_order) }))
    .filter((group) => group.rows.length);
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━ Work ━━━━━━━━━━━━━━━━━━━━━━━━━━━━

export type RentalDeposit = { status: "requested" | "collected" | "returned"; amount: number; currency?: string; bill_id?: number; returned?: number; kept?: number; note?: string };
export type RentalWork = {
  start: Date | null;
  end: Date | null;
  zone: string;
  picked: Date | null;
  returned: Date | null;
  /** Milliseconds past the agreed return. */
  late: number;
  deposit: RentalDeposit | null;
  /** The customer paid the deposit, by its bill or in person, and it is not given back yet. */
  holding: boolean;
  end_local: LocalEnd | null;
};

export function rentalWork(item: Item, bills: any[] | null | undefined, now = Date.now()): RentalWork {
  const rental = item.service_item?.rental ?? {};
  const deposit: RentalDeposit | null = rental.deposit ?? null;
  const zone = serviceZone(item);
  const { start, end } = serviceTimes(item);
  const picked = parseServerTime(rental.picked_up_at);
  const returned = parseServerTime(rental.returned_at);
  const seen = returned?.getTime() ?? (picked ? now : null);
  return {
    start, end, zone, picked, returned, deposit,
    late: end && seen !== null ? Math.max(0, seen - end.getTime()) : 0,
    holding: deposit?.status === "collected" ||
      (deposit?.status === "requested" && !!deposit.bill_id && !!bills?.some((bill) => bill.id === deposit.bill_id && bill.status === "PAYED")),
    end_local: end ? localRentalEnd(end, zone, isHourlyRental(item.product?.outputs)) : null,
  };
}

/** The recorded deposit, or the product's deposit when it is in the order's currency. */
export function rentalDepositAmount(item: Item, currency: string): number {
  if (item.service_item?.rental?.deposit) return Number(item.service_item.rental.deposit.amount);
  return item.product?.currency === currency ? Number(item.product.outputs?.rental?.deposit ?? 0) * item.count : 0;
}

export type ServiceTask = { title: string; progress: number };
export type ServiceWork = {
  item: Item; tasks: ServiceTask[]; done: number; rental: RentalWork | null; finished: boolean;
  /** How far the service is, in percent. */
  share: number;
};

/** What is left to do on one service; no tasks and no rental means there is nothing to track. */
export function serviceWork(item: Item, bills: any[] | null | undefined, now = Date.now()): ServiceWork {
  const tasks = serviceForm(item).includes("tasks") ? (item.service_item?.tasks ?? item.product?.outputs?.tasks ?? []) : [];
  const done = tasks.filter((task: ServiceTask) => task.progress >= 100).length;
  const rental = isRental(item.product?.outputs) ? rentalWork(item, bills, now) : null;
  const finished = rental ? !!rental.returned && !rental.holding : done === tasks.length;
  const parts = rental
    ? [rental.picked, rental.returned, ...(rental.deposit || item.product.outputs.rental?.deposit > 0 ? [rental.deposit?.status === "returned"] : [])].map((step) => (step ? 100 : 0))
    : tasks.map((task: ServiceTask) => Math.min(100, Number(task.progress) || 0));
  return { item, tasks, done, rental, finished, share: finished ? 100 : parts.reduce((sum, part) => sum + part, 0) / parts.length };
}

export type JourneyStep = { key: string; icon: string; state: "done" | "now" | "late" | "wait"; title: string; lines: string[] };

/** Pickup → return → deposit of one rental, in words; the open and the folded row draw the same steps. */
export function rentalJourney(
  { item, rental, currency, vendor, now }: { item: Item; rental: RentalWork; currency: string; vendor?: boolean; now: number },
  format: ReturnType<typeof serviceFormat>,
  translate: (key: string, values?: Record<string, unknown>) => string,
): JourneyStep[] {
  const t = (key: string, values?: Record<string, unknown>) => translate("order_service.rental." + key, values);
  const { start, end, picked, returned, late, deposit, holding } = rental;
  const at = (date: Date | null) => (date ? format.moment(localMoment(date, rental.zone)!) : translate("order_service.schedule.state.ask"));
  const money = (amount: unknown) => format.money(Number(amount), deposit?.currency || currency);
  const place = item.preferences?.location?.title;
  const amount = rentalDepositAmount(item, currency);
  const steps: JourneyStep[] = [
    picked
      ? { key: "pickup", icon: "hand-over", state: "done", title: t("picked_up"), lines: [at(picked), place] }
      : { key: "pickup", icon: "hand-over", state: "now", title: t("pickup"), lines: [at(start), place] },
    returned
      ? { key: "return", icon: "hand-back", state: "done", title: t("returned"), lines: [at(returned), end ? (late >= 60000 ? t("late", { time: format.duration(late) }) : t("on_time")) : ""] }
      : late
        ? { key: "return", icon: "hand-back", state: "late", title: t("return_late"), lines: [t("due", { date: at(end) }), t("late", { time: format.duration(late) })] }
        : { key: "return", icon: "hand-back", state: picked ? "now" : "wait", title: t("return"), lines: [at(end), picked && end ? t("in_time", { time: format.duration(end.getTime() - now) }) : ""] },
  ];
  if (deposit?.status === "returned") {
    const kept = Number(deposit.kept ?? 0);
    steps.push({ key: "deposit", icon: "shield", state: "done", title: t("deposit_returned"), lines: kept
      ? [t("part_of", { part: money(deposit.returned), total: money(amount) }), deposit.note ? t("kept_note", { kept: money(kept), note: deposit.note }) : t("kept", { kept: money(kept) })]
      : [money(amount)] });
  } else if (deposit || item.product?.outputs?.rental?.deposit > 0) {
    const lines = vendor ? [t("deposit_shop")]
      : !deposit ? [t("deposit_none")]
      : !holding ? [t("deposit_waiting")]
      : returned ? [t("deposit_ready")]
      : [t("deposit_paid"), t("deposit_after")];
    steps.push({ key: "deposit", icon: "shield", state: returned && holding && !vendor ? "now" : "wait", title: amount ? t("deposit_amount", { amount: money(amount) }) : t("deposit"), lines });
  }
  return steps.map((step) => ({ ...step, lines: step.lines.filter(Boolean) }));
}

/** What can still be billed: the agreed price without the main payment and every bill that is not canceled. */
export function leftToBill(order: Order): number {
  const billed = (order.bills ?? []).reduce((sum: number, bill: any) => sum + (bill.status === "CANCELED" ? 0 : Number(bill.price)), 0);
  return Math.max(0, Math.round((Number(order.price ?? 0) - Number(order.payment?.amount ?? 0) - billed) * 1e8) / 1e8);
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━ Dates as text ━━━━━━━━━━━━━━━━━━━━━━━━━━━━

/** Short facts on one line; the marks keep a Latin name and a Persian date from mixing their order. */
export const factLine = (facts: (string | null | undefined | false)[]) => facts.filter(Boolean).map((fact) => `\u2068${fact}\u2069`).join(" · ");

export function serviceFormat(locale: string, now = Date.now()) {
  const make = (options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(locale, { timeZone: "UTC", ...options });
  const year = make({ year: "numeric" });
  const short = make({ weekday: "short", month: "short", day: "numeric" });
  const long = make({ weekday: "short", month: "short", day: "numeric", year: "numeric" });
  const clock = make({ hour: "numeric", minute: "2-digit" });
  const span = make({ month: "short", day: "numeric" });
  const long_span = make({ month: "short", day: "numeric", year: "numeric" });
  const month = make({ month: "short" });
  const day = make({ day: "numeric" });
  const weekday = make({ weekday: "short" });
  const this_year = year.format(now);
  const date = (moment: Moment) => (year.format(momentDate(moment)) === this_year ? short : long).format(momentDate(moment));
  const time = (moment: Moment) => (moment.hour === null ? "" : clock.format(momentDate(moment)));
  return {
    date,
    time,
    moment: (moment: Moment) => [date(moment), time(moment)].filter(Boolean).join(locale.startsWith("fa") ? "، " : ", "),
    /** Two hours of the same day, "2:00 – 3:00 PM". */
    hours: (from: Moment, to: Moment) => clock.formatRange(momentDate(from), momentDate(to)),
    /** Short facts of one sentence, "12 tasks, 2 rentals". */
    list: (parts: (string | null | undefined | false)[]) => parts.filter(Boolean).join(locale.startsWith("fa") ? "، " : ", "),
    /** The two largest units, "1 day, 8 hours" or "1 hr 30 min". */
    duration: (milliseconds: number) => {
      const minutes = Math.max(1, Math.round(milliseconds / 60000));
      const parts = [["day", Math.floor(minutes / 1440)], ["hour", Math.floor(minutes / 60) % 24], ["minute", minutes % 60]] as const;
      const first = parts.findIndex(([, value]) => value > 0);
      const days = first === 0;
      return new Intl.ListFormat(locale, { type: "unit", style: days ? "short" : "narrow" }).format(parts.slice(first, first + 2).filter(([, value]) => value > 0)
        .map(([unit, value]) => new Intl.NumberFormat(locale, { style: "unit", unit, unitDisplay: days ? "long" : "short" }).format(value)));
    },
    /** For sentences; a lone amount uses `u-price`. */
    money: (amount: number, currency: string) => {
      try {
        return new Intl.NumberFormat(locale, { style: "currency", currency }).format(amount);
      } catch {
        return `${new Intl.NumberFormat(locale).format(amount)} ${currency}`;
      }
    },
    span: (from: number, to: number) =>
      ([from, to].every((value) => year.format(value * DAY) === this_year) ? span : long_span).formatRange(from * DAY, to * DAY),
    month: (value: number) => month.format(value * DAY),
    day: (value: number) => day.format(value * DAY),
    /** Persian weekdays without their shared ending, so they fit a date column. */
    weekday: (value: number) => weekday.format(value * DAY).replace(/^(.+?)[\s\u200c]?شنبه$/, "$1"),
    /** Weekday numbers as a list; 4 January 1970 was a Sunday. */
    weekdays: (values: number[]) => new Intl.ListFormat(locale, { type: "unit", style: "short" }).format(values.map((value) => weekday.format((value + 3) * DAY))),
  };
}
