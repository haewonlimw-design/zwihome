import { CITIES } from "./cities";
import { approximatePoint, districtOptions } from "./districts";
import type { Anmeldung, MoveOutKind, RoomType } from "./filters";
import type { Lang, TKey } from "./i18n";
import { assertStayDates, stayDateProblem } from "./listing-dates";
import type { PriceUnit } from "./price-unit";
import { roomSize } from "./room-size";

/**
 * The values a poster types about a room, as the form holds them (raw strings,
 * exactly what was typed), and the two things done with them: checking them and
 * turning them into a database row. `/post` and the edit screen of a live room
 * share both, so a room published and a room edited are written the same way.
 */
export type ListingFieldsValues = {
  title: string;
  description: string;
  city: string;
  district: string;
  move_in: string;
  move_out: string;
  /** `fixed` keeps the date; `open_ended` and `tbd` post without one. */
  move_out_kind: MoveOutKind;
  rent_warm: string;
  rent_kalt: string;
  price_unit: PriceUnit;
  deposit: string;
  anmeldung: Anmeldung;
  room_type: RoomType;
  size_sqm: string;
  language: Lang;
  /**
   * The host wants the room in their own words only: no translation, and only
   * readers of `language` see it on the board, the map and in alert mails.
   */
  only_original_language: boolean;
  external_contact: string;
};

/** The empty form a new post starts from. */
export function emptyListingFields(lang: Lang): ListingFieldsValues {
  return {
    title: "",
    description: "",
    // The Seoul catalogue's first area: the select shows this, so the default
    // has to be an area the catalogue knows.
    city: CITIES[0]?.name ?? "Mapo · Hongdae/Sinchon",
    district: "",
    move_in: "",
    move_out: "",
    move_out_kind: "fixed",
    rent_warm: "",
    rent_kalt: "",
    price_unit: "month",
    deposit: "",
    anmeldung: "negotiable",
    room_type: "wg",
    size_sqm: "",
    language: lang,
    only_original_language: false,
    external_contact: "",
  };
}

/** The message key for one typed date, or null when the date can be stored. */
function dateError(date: string): TKey | null {
  const problem = stayDateProblem(date);
  if (problem === "range") return "post.errorDateRange";
  if (problem === "format") return "post.errorDateInvalid";
  return null;
}

/**
 * What is wrong with the form, as the message key to show, or null when it can
 * be published. The size is optional, but a figure that is not a size is
 * refused rather than dropped silently, and a date the reader could not make
 * sense of — a year typed as `202702` — stops the post instead of being
 * published as "Invalid Date".
 */
export function listingFormError(values: ListingFieldsValues): TKey | null {
  const rentWarm = Number(values.rent_warm);
  const fixedEnd = values.move_out_kind === "fixed";
  if (values.title.trim().length < 3) return "post.errorTitle";
  if (!values.move_in || (fixedEnd && !values.move_out)) return "post.errorDatesMissing";
  if (dateError(values.move_in)) return dateError(values.move_in);
  if (fixedEnd) {
    const endProblem = dateError(values.move_out);
    if (endProblem) return endProblem;
  }
  if (fixedEnd && values.move_out < values.move_in) return "post.errorDates";
  if (!values.city) return "post.errorDistrict";
  if (districtOptions(values.city).length > 0 && !values.district) {
    return "post.errorDistrictNeighbourhood";
  }
  if (!Number.isFinite(rentWarm) || rentWarm <= 0) return "post.errorRent";
  if (values.size_sqm.trim() !== "" && listingSizeSqm(values) === null) return "post.errorSize";
  return null;
}

/** The floor area in whole ㎡, or null when the poster gave none (or gave no number). */
export function listingSizeSqm(values: ListingFieldsValues): number | null {
  return values.size_sqm.trim() === "" ? null : roomSize(Number(values.size_sqm));
}

/**
 * The columns a form fills. A town outside the city list keeps its own name in
 * the district field, and the pin sits at the district's centre rather than at
 * an address. The outside contact is only ever sent by the Zwihome team; the
 * database checks that again and keeps it from anyone else.
 */
export function listingFieldsRow(
  values: ListingFieldsValues,
  { photos, proxyPoster }: { photos: string[]; proxyPoster: boolean },
): Record<string, unknown> {
  const fixedEnd = values.move_out_kind === "fixed";
  const district = values.district.trim() === "" ? values.city : values.district.trim();
  const point = approximatePoint(values.city, district);
  const rentKalt = values.rent_kalt.trim() === "" ? null : Number(values.rent_kalt);
  const deposit = values.deposit.trim() === "" ? 0 : Number(values.deposit);
  const contact = values.external_contact.trim();

  // The dates go to the database as typed, so the rules that keep "Invalid
  // Date" off a card are applied one last time here. The forms check first.
  const moveOut = fixedEnd ? values.move_out : null;
  assertStayDates({ move_in: values.move_in, move_out: moveOut });

  return {
    title: values.title.trim().slice(0, 140),
    description: values.description.trim().slice(0, 6000),
    city: values.city,
    district,
    move_in: values.move_in,
    move_out: moveOut,
    move_out_kind: values.move_out_kind,
    rent_warm: Math.round(Number(values.rent_warm)),
    price_unit: values.price_unit,
    rent_kalt: rentKalt === null ? null : Math.round(rentKalt),
    deposit: Math.round(Number.isFinite(deposit) ? deposit : 0),
    anmeldung: values.anmeldung,
    room_type: values.room_type,
    size_sqm: listingSizeSqm(values),
    language: values.language,
    only_original_language: values.only_original_language === true,
    lat: point.lat,
    lng: point.lng,
    photos,
    // An empty field clears a proxy room's contact; anyone else cannot set it,
    // so their update never mentions the column at all.
    ...(proxyPoster ? { external_contact: contact === "" ? null : contact.slice(0, 300) } : {}),
  };
}
