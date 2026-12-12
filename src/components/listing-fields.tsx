import { TermHint } from "@/components/term-hint";
import { useLang } from "@/hooks/use-lang";
import { cityLabel, MORE_CITIES, OTHER_CITY, POPULAR_CITIES } from "@/lib/cities";
import { districtOptions } from "@/lib/districts";
import type { Anmeldung, MoveOutKind, RoomType } from "@/lib/filters";
import { LANGS, LANG_LABEL, LANG_NATIVE, type Lang } from "@/lib/i18n";
import { MAX_STAY_YEAR, MIN_STAY_YEAR, stayDateProblem } from "@/lib/listing-dates";
import type { ListingFieldsValues } from "@/lib/listing-form";
import { PRICE_UNITS, priceUnitLongKey, type PriceUnit } from "@/lib/price-unit";
import { MAX_SIZE_SQM, MIN_SIZE_SQM } from "@/lib/room-size";

const inputClass = "field";

type Props = {
  values: ListingFieldsValues;
  onChange: (patch: Partial<ListingFieldsValues>) => void;
  /** The Zwihome team may post a room that is arranged through an outside contact. */
  proxyPoster?: boolean;
  /** Called when the poster picks a language themselves; the app language then stops following. */
  onLanguagePicked?: () => void;
  /** Heading of the section; the edit screen names the room's own details. */
  title?: string;
};

/**
 * The room's fields, as `/post` and the edit screen show them. Values arrive as
 * the raw strings the inputs hold, because that is what the poster typed —
 * validation happens once, on save (see `listing-form.ts`).
 */
export function ListingFields({
  values,
  onChange,
  proxyPoster = false,
  onLanguagePicked,
  title,
}: Props) {
  const { lang, t } = useLang();

  // A date the reader could not make sense of is named under the field itself,
  // in the visitor's language, as soon as it is typed: the browser's own bubble
  // speaks its own locale, and the host should not have to press save to learn
  // that the year is wrong.
  const dateHint = (value: string) => {
    // An empty field is not a mistake yet: the hint waits for something typed.
    if (value.trim() === "") return null;
    const problem = stayDateProblem(value);
    if (!problem) return null;
    return (
      <span className="block text-[12px] leading-snug text-destructive">
        {t(problem === "range" ? "post.errorDateRange" : "post.errorDateInvalid", {
          from: MIN_STAY_YEAR,
          to: MAX_STAY_YEAR,
        })}
      </span>
    );
  };

  return (
    <section className="space-y-3 rounded-2xl bg-card p-4 text-card-foreground shadow-card">
      <h2 className="font-display text-base font-semibold">{title ?? t("post.formTitle")}</h2>

      <label className="block space-y-1">
        <span className="text-sm font-medium text-muted-foreground">{t("post.fieldTitle")}</span>
        <input
          className={inputClass}
          maxLength={140}
          required
          value={values.title}
          onChange={(event) => onChange({ title: event.target.value })}
        />
      </label>

      <label className="block space-y-1">
        <span className="text-sm font-medium text-muted-foreground">
          {t("post.fieldDescription")}
        </span>
        <textarea
          className="min-h-40 w-full rounded-lg border border-input bg-background p-3 text-base focus-visible:outline-2 focus-visible:outline-ring sm:text-sm"
          maxLength={6000}
          value={values.description}
          onChange={(event) => onChange({ description: event.target.value })}
        />
      </label>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <label className="col-span-1 space-y-1 sm:col-span-1">
          <span className="text-sm font-medium text-muted-foreground">{t("post.fieldCity")}</span>
          <select
            className={inputClass}
            required
            value={values.city}
            onChange={(event) => {
              const city = event.target.value;
              onChange({ city, district: city === values.city ? values.district : "" });
            }}
          >
            <optgroup label={t("filters.topCities")}>
              {POPULAR_CITIES.map((city) => (
                <option key={city.name} value={city.name}>
                  {cityLabel(city.name, lang)}
                </option>
              ))}
            </optgroup>
            <optgroup label={t("filters.moreCities")}>
              {MORE_CITIES.map((city) => (
                <option key={city.name} value={city.name}>
                  {cityLabel(city.name, lang)}
                </option>
              ))}
            </optgroup>
            <option value={OTHER_CITY}>{cityLabel(OTHER_CITY, lang)}</option>
          </select>
        </label>
        <label className="col-span-1 space-y-1 sm:col-span-1">
          <span className="text-sm font-medium text-muted-foreground">
            {t("post.fieldDistrict")}
          </span>
          {districtOptions(values.city).length > 0 ? (
            <select
              className={inputClass}
              required
              value={values.district}
              onChange={(event) => onChange({ district: event.target.value })}
            >
              <option value="">—</option>
              {districtOptions(values.city).map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          ) : (
            <input
              className={inputClass}
              value={values.district}
              placeholder={t("filters.neighbourhoodPlaceholder")}
              onChange={(event) => onChange({ district: event.target.value })}
            />
          )}
        </label>
        <label className="space-y-1">
          <span className="text-sm font-medium text-muted-foreground">{t("post.fieldMoveIn")}</span>
          <input
            type="date"
            className={inputClass}
            required
            min={`${MIN_STAY_YEAR}-01-01`}
            max={`${MAX_STAY_YEAR}-12-31`}
            value={values.move_in}
            onChange={(event) => onChange({ move_in: event.target.value })}
          />
          {dateHint(values.move_in)}
        </label>
        <label className="space-y-1">
          <span className="text-sm font-medium text-muted-foreground">
            {t("post.fieldMoveOut")}
          </span>
          <select
            className={inputClass}
            value={values.move_out_kind}
            onChange={(event) => {
              const kind = event.target.value as MoveOutKind;
              onChange({
                move_out_kind: kind,
                move_out: kind === "fixed" ? values.move_out : "",
              });
            }}
          >
            <option value="fixed">{t("post.moveOutFixed")}</option>
            <option value="open_ended">{t("post.moveOutOpen")}</option>
            <option value="tbd">{t("post.moveOutTbd")}</option>
          </select>
        </label>
        {values.move_out_kind === "fixed" && (
          <label className="col-span-1 space-y-1 sm:col-span-1">
            <span className="text-sm font-medium text-muted-foreground">
              {t("post.fieldMoveOut")}
            </span>
            <input
              type="date"
              className={inputClass}
              required
              min={values.move_in || `${MIN_STAY_YEAR}-01-01`}
              max={`${MAX_STAY_YEAR}-12-31`}
              value={values.move_out}
              onChange={(event) => onChange({ move_out: event.target.value })}
            />
            {dateHint(values.move_out)}
          </label>
        )}
        {values.move_out_kind !== "fixed" && (
          <p className="col-span-1 self-end text-sm text-muted-foreground sm:col-span-1">
            {t("post.moveOutHint")}
          </p>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <label className="space-y-1">
          <span className="flex items-center gap-1 text-sm font-medium text-muted-foreground">
            {t("post.fieldRentWarm")}
            <TermHint text={t("term.warmHint")} label={t("post.fieldRentWarm")} />
          </span>
          <input
            type="number"
            inputMode="numeric"
            min={0}
            className={inputClass}
            required
            value={values.rent_warm}
            onChange={(event) => onChange({ rent_warm: event.target.value })}
          />
        </label>
        <label className="space-y-1">
          <span className="flex items-center gap-1 text-sm font-medium text-muted-foreground">
            {t("post.fieldRentKalt")}
            <TermHint text={t("term.kaltHint")} label={t("post.fieldRentKalt")} />
          </span>
          <input
            type="number"
            inputMode="numeric"
            min={0}
            className={inputClass}
            value={values.rent_kalt}
            onChange={(event) => onChange({ rent_kalt: event.target.value })}
          />
        </label>
        <label className="space-y-1">
          <span className="text-sm font-medium text-muted-foreground">
            {t("post.fieldPriceUnit")}
          </span>
          <select
            className={inputClass}
            value={values.price_unit}
            onChange={(event) => onChange({ price_unit: event.target.value as PriceUnit })}
          >
            {PRICE_UNITS.map((unit) => (
              <option key={unit} value={unit}>
                {t(priceUnitLongKey(unit))}
              </option>
            ))}
          </select>
        </label>
        <label className="space-y-1">
          <span className="text-sm font-medium text-muted-foreground">
            {t("post.fieldDeposit")}
          </span>
          <input
            type="number"
            inputMode="numeric"
            min={0}
            className={inputClass}
            value={values.deposit}
            onChange={(event) => onChange({ deposit: event.target.value })}
          />
        </label>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <label className="space-y-1">
          <span className="flex items-center gap-1 text-sm font-medium text-muted-foreground">
            {t("post.fieldAnmeldung")}
            <TermHint text={t("term.anmeldungHint")} label={t("post.fieldAnmeldung")} />
          </span>
          <select
            className={inputClass}
            value={values.anmeldung}
            onChange={(event) => onChange({ anmeldung: event.target.value as Anmeldung })}
          >
            <option value="yes">{t("filters.yes")}</option>
            <option value="negotiable">{t("filters.negotiable")}</option>
            <option value="no">{t("filters.no")}</option>
          </select>
        </label>
        <label className="space-y-1">
          <span className="text-sm font-medium text-muted-foreground">
            {t("post.fieldRoomType")}
          </span>
          <select
            className={inputClass}
            value={values.room_type}
            onChange={(event) => onChange({ room_type: event.target.value as RoomType })}
          >
            <option value="wg">{t("filters.typeWg")}</option>
            <option value="studio">{t("filters.typeStudio")}</option>
            <option value="flat">{t("filters.typeFlat")}</option>
          </select>
        </label>
        <label className="space-y-1">
          <span className="text-sm font-medium text-muted-foreground">{t("post.fieldSize")}</span>
          <input
            type="number"
            inputMode="numeric"
            min={MIN_SIZE_SQM}
            max={MAX_SIZE_SQM}
            step={1}
            className={inputClass}
            placeholder="18"
            value={values.size_sqm}
            onChange={(event) => onChange({ size_sqm: event.target.value })}
          />
        </label>
        <label className="space-y-1">
          <span className="text-sm font-medium text-muted-foreground">
            {t("post.fieldLanguage")}
          </span>
          <select
            className={inputClass}
            value={values.language}
            onChange={(event) => {
              onLanguagePicked?.();
              onChange({ language: event.target.value as Lang });
            }}
          >
            {LANGS.map((code) => (
              <option key={code} value={code}>
                {LANG_LABEL[code]}
              </option>
            ))}
          </select>
        </label>
      </div>

      {/* A room kept in the host's own words is never translated and shows
          only to readers of that language; the hint says both, so the smaller
          audience is the host's choice and not a surprise later. */}
      <label className="flex items-start gap-2.5 rounded-lg border border-input bg-background p-3">
        <input
          type="checkbox"
          className="mt-0.5 size-4 shrink-0 accent-foreground"
          checked={values.only_original_language}
          onChange={(event) => onChange({ only_original_language: event.target.checked })}
        />
        <span className="min-w-0 space-y-0.5">
          <span className="block text-sm font-medium">{t("post.fieldOnlyOriginal")}</span>
          <span className="block text-[12.5px] leading-snug text-muted-foreground">
            {t("post.onlyOriginalHint", { lang: LANG_NATIVE[values.language] })}
          </span>
        </span>
      </label>

      {proxyPoster && (
        <label className="block space-y-1 rounded-lg border border-dashed border-accent p-3">
          <span className="text-sm font-medium text-muted-foreground">
            {t("post.fieldExternalContact")}
          </span>
          <input
            className={inputClass}
            maxLength={300}
            placeholder={t("post.externalContactPlaceholder")}
            value={values.external_contact}
            onChange={(event) => onChange({ external_contact: event.target.value })}
          />
          <span className="mt-1 block text-sm text-muted-foreground">
            {t("post.externalContactHint")}
          </span>
        </label>
      )}
    </section>
  );
}
