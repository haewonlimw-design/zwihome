import { useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, ImagePlus, Loader2, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { ListingFields } from "@/components/listing-fields";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { useLang } from "@/hooks/use-lang";
import { supabase } from "@/integrations/supabase/client";
import { translateListing } from "@/lib/ai.functions";
import { canSetExternalContact } from "@/lib/external-contact";
import { isLang, type Lang } from "@/lib/i18n";
import { MAX_STAY_YEAR, MIN_STAY_YEAR } from "@/lib/listing-dates";
import { listingFieldsRow, listingFormError, type ListingFieldsValues } from "@/lib/listing-form";
import { MAX_PHOTOS, PHOTO_BUCKET, isPhotoFile, photoPath } from "@/lib/listing-photos";
import { MAX_SIZE_SQM, MIN_SIZE_SQM } from "@/lib/room-size";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const Route = createFileRoute("/listings/$id_/edit")({
  head: () => ({
    meta: [
      { title: "매물 수정 — 쯔비홈" },
      { name: "description", content: "링크는 그대로 두고 매물 내용만 고칩니다." },
    ],
  }),
  component: EditListing,
});

/** The room as its owner's edit form needs it, read straight from the row. */
type EditableRow = {
  id: string;
  owner_id: string;
  title: string;
  description: string;
  city: string;
  district: string;
  move_in: string;
  move_out: string | null;
  move_out_kind: string;
  rent_warm: number;
  price_unit: string;
  rent_kalt: number | null;
  deposit: number;
  anmeldung: string;
  room_type: string;
  size_sqm: number | null;
  language: string;
  only_original_language: boolean | null;
  external_contact: string | null;
  photos: string[];
};

function isMoveOutKind(value: string): value is ListingFieldsValues["move_out_kind"] {
  return value === "fixed" || value === "open_ended" || value === "tbd";
}

function isAnmeldung(value: string): value is ListingFieldsValues["anmeldung"] {
  return value === "yes" || value === "no" || value === "negotiable";
}

function isRoomType(value: string): value is ListingFieldsValues["room_type"] {
  return value === "wg" || value === "studio" || value === "flat";
}

function isLangValue(value: string): value is Lang {
  // Every one of the fifteen boards, not only the first four: a room written in
  // Japanese must keep its language when its host edits it.
  return isLang(value);
}

function isPriceUnit(value: string): value is ListingFieldsValues["price_unit"] {
  return value === "month" || value === "week" || value === "day";
}

/** The row as the edit form shows it; anything unexpected falls back to safe defaults. */
function fieldsFromRow(row: EditableRow): ListingFieldsValues {
  return {
    title: row.title,
    description: row.description ?? "",
    city: row.city,
    district: row.district ?? "",
    move_in: row.move_in,
    move_out: row.move_out ?? "",
    move_out_kind: isMoveOutKind(row.move_out_kind)
      ? row.move_out_kind
      : row.move_out
        ? "fixed"
        : "open_ended",
    rent_warm: String(row.rent_warm),
    rent_kalt: row.rent_kalt === null ? "" : String(row.rent_kalt),
    price_unit: isPriceUnit(row.price_unit) ? row.price_unit : "month",
    deposit: row.deposit > 0 ? String(row.deposit) : "",
    anmeldung: isAnmeldung(row.anmeldung) ? row.anmeldung : "negotiable",
    room_type: isRoomType(row.room_type) ? row.room_type : "wg",
    size_sqm: row.size_sqm === null ? "" : String(row.size_sqm),
    language: isLangValue(row.language) ? row.language : "en",
    // Missing on a database before migration 0021: the room is translated.
    only_original_language: row.only_original_language === true,
    external_contact: row.external_contact ?? "",
  };
}

/** What the screen knows about the room before the form can be filled. */
type Load =
  | { status: "loading" }
  | { status: "error" }
  | { status: "missing" }
  | { status: "ready"; row: EditableRow };

const EDIT_COLUMNS =
  "id, owner_id, title, description, city, district, move_in, move_out, move_out_kind, rent_warm, price_unit, rent_kalt, deposit, anmeldung, room_type, size_sqm, language, only_original_language, external_contact, photos";

function EditListing() {
  const { id } = Route.useParams();
  const { t } = useLang();
  const { user, ready } = useAuth();

  if (!UUID.test(id)) return <EditGone />;
  if (!ready) return <EditLoading />;
  if (!user) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center text-white">
        <h1 className="text-xl font-semibold tracking-[-0.02em]">{t("account.loginTitle")}</h1>
        <p className="mt-2 text-sm text-white/65">{t("account.loginBody")}</p>
        <Button asChild className="mt-6 rounded-full">
          <Link to="/auth" search={{ redirect: `/listings/${id}/edit` }}>
            {t("header.signIn")}
          </Link>
        </Button>
      </div>
    );
  }
  return <EditForm id={id} userId={user.id} email={user.email ?? ""} />;
}

function EditLoading() {
  const { t } = useLang();
  return (
    <div className="mx-auto flex max-w-md items-center justify-center px-4 py-20 text-sm text-white/65">
      <Loader2 className="mr-2 size-4 animate-spin" aria-hidden="true" />
      {t("common.loading")}
    </div>
  );
}

/** Shown when the room is gone, or when it belongs to somebody else. */
function EditNotice({ title, body }: { title: string; body?: string }) {
  const { t } = useLang();
  return (
    <div className="mx-auto max-w-md px-4 py-20 text-center text-white">
      <h1 className="font-display text-xl font-semibold">{title}</h1>
      {body && <p className="mt-2 text-sm text-white/65">{body}</p>}
      <Button asChild variant="outline" className="mt-6 rounded-full">
        <Link to="/" search={{}}>
          {t("edit.backToRoom")}
        </Link>
      </Button>
    </div>
  );
}

function EditGone() {
  const { t } = useLang();
  return <EditNotice title={t("edit.notFound")} />;
}

function EditForm({ id, userId, email }: { id: string; userId: string; email: string }) {
  const { t } = useLang();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [form, setForm] = useState<ListingFieldsValues | null>(null);
  const [keptPhotos, setKeptPhotos] = useState<string[]>([]);
  const [signed, setSigned] = useState<Record<string, string>>({});
  const [added, setAdded] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const [busy, setBusy] = useState<"idle" | "saving" | "translating">("idle");
  const [load, setLoad] = useState<Load>({ status: "loading" });

  const proxyPoster = canSetExternalContact(email);
  const row = load.status === "ready" ? load.row : null;

  // The room is read with the member's own token and only when the screen
  // opens: what the form starts from is always the room as it is now, never a
  // copy left in the client from an earlier visit.
  useEffect(() => {
    let live = true;
    setLoad({ status: "loading" });
    void (async () => {
      const { data, error } = await supabase
        .from("listings")
        .select(EDIT_COLUMNS)
        .eq("id", id)
        .maybeSingle();
      if (!live) return;
      if (error) {
        setLoad({ status: "error" });
        return;
      }
      if (!data) {
        setLoad({ status: "missing" });
        return;
      }
      const found = data as unknown as EditableRow;
      setLoad({ status: "ready", row: found });
      setForm(fieldsFromRow(found));
      setKeptPhotos(found.photos ?? []);
      if (!found.photos || found.photos.length === 0) return;
      // Sign the stored photo paths, so the host sees the pictures the room
      // already has and can take one off.
      const { data: urls } = await supabase.storage
        .from(PHOTO_BUCKET)
        .createSignedUrls(found.photos, 60 * 60);
      if (!live) return;
      const map: Record<string, string> = {};
      for (const item of urls ?? []) {
        if (item.path && item.signedUrl) map[item.path] = item.signedUrl;
      }
      setSigned(map);
    })();
    return () => {
      live = false;
    };
  }, [id, userId]);

  useEffect(() => {
    const urls = added.map((file) => URL.createObjectURL(file));
    setPreviews(urls);
    return () => urls.forEach((url) => URL.revokeObjectURL(url));
  }, [added]);

  if (load.status === "loading") return <EditLoading />;
  if (load.status === "error") return <EditNotice title={t("common.error")} />;
  if (load.status === "missing") return <EditGone />;
  if (load.row.owner_id !== userId) {
    return <EditNotice title={t("edit.notOwner")} body={t("edit.notOwnerBody")} />;
  }
  if (!form) return <EditLoading />;

  const addFiles = (files: FileList | null) => {
    if (!files) return;
    const incoming = Array.from(files);
    const accepted = incoming.filter(isPhotoFile);
    if (accepted.length !== incoming.length) toast.error(t("post.photoHint"));
    setAdded((current) =>
      [...current, ...accepted].slice(0, Math.max(MAX_PHOTOS - keptPhotos.length, 0)),
    );
  };

  const save = async () => {
    if (!form || !row) return;
    const problem = listingFormError(form);
    if (problem) {
      toast.error(
        t(problem, {
          min: MIN_SIZE_SQM,
          max: MAX_SIZE_SQM,
          from: MIN_STAY_YEAR,
          to: MAX_STAY_YEAR,
        }),
      );
      return;
    }

    setBusy("saving");
    try {
      const uploaded: string[] = [];
      for (const file of added) {
        const path = photoPath(userId, file);
        const { error: uploadError } = await supabase.storage
          .from(PHOTO_BUCKET)
          .upload(path, file, { contentType: file.type, upsert: false });
        if (uploadError) {
          toast.error(t("post.errorGeneral"));
          return;
        }
        uploaded.push(path);
      }

      const rowValues = listingFieldsRow(form, {
        photos: [...keptPhotos, ...uploaded],
        proxyPoster,
      });
      // `.select` is what tells a refused write (a room that is not the
      // caller's) from a saved one: RLS answers no rows rather than an error.
      let { data: saved, error } = await supabase
        .from("listings")
        .update(rowValues as never)
        .eq("id", id)
        .select("id");
      if (error && /only_original_language/i.test(error.message)) {
        // No migration 0021 yet: everything else is still saved.
        const rest = { ...rowValues };
        delete rest["only_original_language"];
        ({ data: saved, error } = await supabase
          .from("listings")
          .update(rest as never)
          .eq("id", id)
          .select("id"));
      }
      if (error || !saved || saved.length === 0) {
        toast.error(t("post.errorGeneral"));
        return;
      }

      // Photos taken off the room no longer belong to it; the room is saved
      // first, so a failed cleanup can never cost the host a picture.
      const removed = (row.photos ?? []).filter((path) => !keptPhotos.includes(path));
      if (removed.length > 0) {
        void supabase.storage
          .from(PHOTO_BUCKET)
          .remove(removed)
          .catch(() => {});
      }

      await queryClient.invalidateQueries({ queryKey: ["listings"] });
      await queryClient.invalidateQueries({ queryKey: ["my-listings", userId] });
      await queryClient.invalidateQueries({ queryKey: ["favorites"] });
      toast.success(t("account.updated"));

      // The room's own words changed: the stored translations no longer say
      // what the host wrote. They are made again in all three languages; a
      // failed translation never undoes the edit.
      const wordsChanged =
        form.title.trim() !== row.title.trim() ||
        form.description.trim() !== (row.description ?? "").trim() ||
        form.language !== row.language;
      // A room the host keeps in their own language is never translated; the
      // old translations stay in the table but are no longer read.
      if (wordsChanged && !form.only_original_language) {
        setBusy("translating");
        const result = await translateListing({ data: { id, force: true } }).catch(() => null);
        toast[result?.ok ? "success" : "error"](
          result?.ok ? t("post.translated") : t("post.translateFailed"),
        );
        await queryClient.invalidateQueries({ queryKey: ["listings"] });
      }

      await navigate({ to: "/listings/$id", params: { id } });
    } finally {
      setBusy("idle");
    }
  };

  const shownPhotos = keptPhotos.length + added.length;
  const saving = busy !== "idle";

  return (
    <div className="mx-auto max-w-3xl px-4 pb-28 py-6 text-white sm:px-6 md:pb-8">
      <Button
        asChild
        variant="ghost"
        size="sm"
        className="-ml-2.5 mb-3 h-9 rounded-full text-[13px] font-medium text-white/70 hover:bg-white/10 hover:text-white"
      >
        <Link to="/listings/$id" params={{ id }}>
          <ArrowLeft aria-hidden="true" />
          {t("edit.backToRoom")}
        </Link>
      </Button>

      <div className="mb-5 space-y-1">
        <h1 className="text-2xl font-semibold tracking-[-0.03em] sm:text-3xl">{t("edit.title")}</h1>
        <p className="text-sm text-white/65">{t("edit.subtitle")}</p>
      </div>

      <form
        className="space-y-5"
        onSubmit={(event) => {
          event.preventDefault();
          void save();
        }}
      >
        <ListingFields
          values={form}
          onChange={(patch) => setForm({ ...form, ...patch })}
          proxyPoster={proxyPoster}
        />

        <section className="space-y-3 rounded-2xl bg-card p-4 text-card-foreground shadow-card">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-semibold">{t("post.fieldPhotos")}</h2>
            {shownPhotos > 0 && (
              <span className="text-sm text-muted-foreground">
                {t("post.photosSelected", { n: shownPhotos })}
              </span>
            )}
          </div>

          <div className="flex flex-wrap gap-2">
            {keptPhotos.map((path) => (
              <div
                key={path}
                className="relative size-20 overflow-hidden rounded-lg border border-border"
              >
                {signed[path] ? (
                  <img src={signed[path]} alt="" className="size-full object-cover" />
                ) : (
                  <div className="size-full bg-secondary" />
                )}
                <button
                  type="button"
                  aria-label={t("post.photoRemove")}
                  onClick={() =>
                    setKeptPhotos((current) => current.filter((item) => item !== path))
                  }
                  className="absolute right-0.5 top-0.5 grid size-6 place-items-center rounded-full bg-foreground/80 text-background"
                >
                  <X className="size-3.5" aria-hidden="true" />
                </button>
              </div>
            ))}
            {previews.map((url, index) => (
              <div
                key={url}
                className="relative size-20 overflow-hidden rounded-lg border border-border"
              >
                <img src={url} alt="" className="size-full object-cover" />
                <button
                  type="button"
                  aria-label={t("post.photoRemove")}
                  onClick={() => setAdded((current) => current.filter((_, i) => i !== index))}
                  className="absolute right-0.5 top-0.5 grid size-6 place-items-center rounded-full bg-foreground/80 text-background"
                >
                  <X className="size-3.5" aria-hidden="true" />
                </button>
              </div>
            ))}
            {shownPhotos < MAX_PHOTOS && (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="grid size-20 place-items-center rounded-lg border border-dashed border-input text-muted-foreground transition-colors hover:border-foreground hover:text-foreground"
              >
                <ImagePlus className="size-5" aria-hidden="true" />
              </button>
            )}
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            onChange={(event) => {
              addFiles(event.target.files);
              event.target.value = "";
            }}
          />
          <p className="text-sm text-muted-foreground">{t("post.photoHint")}</p>
        </section>

        <p className="text-sm text-white/55">{t("edit.translationNote")}</p>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <Button
            type="submit"
            size="lg"
            disabled={saving}
            className="h-12 w-full sm:h-10 sm:w-auto sm:min-w-40"
          >
            {saving && <Loader2 className="animate-spin" aria-hidden="true" />}
            {busy === "translating"
              ? t("post.translating")
              : busy === "saving"
                ? t("edit.saving")
                : t("edit.save")}
          </Button>
          <Button
            asChild
            variant="ghost"
            size="lg"
            className="h-12 w-full text-white/70 hover:bg-white/10 hover:text-white sm:h-10 sm:w-auto"
          >
            <Link to="/listings/$id" params={{ id }}>
              {t("common.cancel")}
            </Link>
          </Button>
        </div>
      </form>
    </div>
  );
}
