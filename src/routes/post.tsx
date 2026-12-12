import { useQueryClient } from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { ImagePlus, Loader2, Sparkles, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { ListingFields } from "@/components/listing-fields";
import { PostBoostOffer } from "@/components/featured-boost";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { useLang } from "@/hooks/use-lang";
import { supabase } from "@/integrations/supabase/client";
import { parseListingText, translateListing } from "@/lib/ai.functions";
import { notifyNewListing } from "@/lib/alerts.functions";
import { isCity } from "@/lib/cities";
import { DISTRICT_NAMES } from "@/lib/districts";
import { canSetExternalContact } from "@/lib/external-contact";
import { boostEndLabel, passProblemKey, takeLaunchPass } from "@/lib/featured";
import type { Anmeldung, RoomType } from "@/lib/filters";
import { LANG_NATIVE, type Lang } from "@/lib/i18n";
import { MAX_STAY_YEAR, MIN_STAY_YEAR } from "@/lib/listing-dates";
import {
  emptyListingFields,
  listingFieldsRow,
  listingFormError,
  type ListingFieldsValues,
} from "@/lib/listing-form";
import { MAX_PHOTOS, PHOTO_BUCKET, isPhotoFile, photoPath } from "@/lib/listing-photos";
import { listingsQuery } from "@/lib/listings";
import { clearDraft, loadDraft, saveDraft, type DraftForm } from "@/lib/post-draft";
import { MAX_SIZE_SQM, MIN_SIZE_SQM, roomSizeFromText } from "@/lib/room-size";

export const Route = createFileRoute("/post")({
  head: () => ({
    meta: [
      { title: "매물 올리기 — 쯔비홈" },
      {
        name: "description",
        content:
          "페북·카톡·위챗에 쓴 단기 전대 글을 붙여넣으면 한 번에 매물로 올라갑니다. Your draft is kept while you sign up.",
      },
      { property: "og:title", content: "매물 올리기 — 쯔비홈" },
    ],
  }),
  component: PostPage,
});

type FormState = ListingFieldsValues & { furnished: boolean; visibility: "all" | "language" };

const inputClass = "field";

function PostPage() {
  const { t } = useLang();
  const { user, ready } = useAuth();

  if (!ready) {
    return (
      <div className="mx-auto flex max-w-md items-center justify-center px-4 py-20 text-sm text-white/65">
        <Loader2 className="mr-2 size-4 animate-spin" aria-hidden="true" />
        {t("common.loading")}
      </div>
    );
  }

  // Guests fill the form too; publishing sends them to sign up and their draft
  // comes back with them, so nothing they typed is lost.
  return <PostForm user={{ id: user?.id ?? null, email: user?.email ?? null }} />;
}

function emptyForm(lang: Lang): FormState {
  return { ...emptyListingFields(lang), furnished: true, visibility: "all" };
}

function PostForm({ user }: { user: { id: string | null; email: string | null } }) {
  const { lang, t } = useLang();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const restored = useRef(false);

  const [pasted, setPasted] = useState("");
  const [filling, setFilling] = useState(false);
  const [form, setForm] = useState<FormState>(() => emptyForm(lang));
  const [languageTouched, setLanguageTouched] = useState(false);
  const [photos, setPhotos] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const [busy, setBusy] = useState<"idle" | "saving" | "translating">("idle");
  // One tap on the launch offer arms a pass for the room being written; it is
  // spent the moment the room is live.
  const [boostArmed, setBoostArmed] = useState(false);

  const proxyPoster = canSetExternalContact(user.email);

  // A draft from an earlier visit (or from before signing up) wins over the
  // empty form; it is read once, after the first render.
  useEffect(() => {
    const saved = loadDraft();
    restored.current = true;
    if (!saved) return;
    setForm((current) => ({ ...current, ...saved.form }));
    if (saved.form.language) setLanguageTouched(true);
    toast(t("post.draftRestored"));
  }, [t]);

  // The listing language follows the app language until the poster picks one.
  useEffect(() => {
    if (!languageTouched) setForm((current) => ({ ...current, language: lang }));
  }, [lang, languageTouched]);

  // Every field change is written to the draft, a moment after typing stops.
  useEffect(() => {
    if (!restored.current) return;
    if (busy !== "idle") return;
    const timer = window.setTimeout(() => saveDraft(form as DraftForm), 500);
    return () => window.clearTimeout(timer);
  }, [form, busy]);

  useEffect(() => {
    const urls = photos.map((file) => URL.createObjectURL(file));
    setPreviews(urls);
    return () => urls.forEach((url) => URL.revokeObjectURL(url));
  }, [photos]);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((current) => ({ ...current, [key]: value }));

  const askToSignUp = () => {
    saveDraft(form as DraftForm);
    void navigate({ to: "/auth", search: { mode: "signup", redirect: "/post" } });
  };

  const autoFill = async () => {
    const text = pasted.trim();
    if (text.length < 10) {
      toast(t("post.autoFillEmpty"));
      return;
    }
    if (!user.id) {
      toast(t("post.autoFillFailed"), {
        description: t("account.loginBody"),
        action: { label: t("header.signIn"), onClick: askToSignUp },
      });
      return;
    }
    setFilling(true);
    try {
      const result = await parseListingText({ data: { text } });
      if (!result.ok) {
        toast.error(t(result.reason === "quota" ? "post.aiQuota" : "post.autoFillFailed"));
        return;
      }
      const fields = result.fields;
      // A Berlin neighbourhood in the answer is itself proof of Berlin; any
      // other city keeps whatever neighbourhood the post named.
      const city = isCity(fields.city)
        ? fields.city
        : DISTRICT_NAMES.includes(fields.district)
          ? "Berlin"
          : "";
      // The AI usually names the floor area; when it does not, the pasted text
      // is read here ("18㎡", "18 m²", "18 qm", "49.04 m²" → 49).
      const size = fields.size_sqm ?? roomSizeFromText(text);
      setForm((current) => ({
        ...current,
        title: fields.title || current.title,
        description: fields.summary || current.description,
        city: city || current.city,
        district:
          city === "Berlin"
            ? DISTRICT_NAMES.includes(fields.district)
              ? fields.district
              : ""
            : fields.district || current.district,
        move_in: fields.move_in || current.move_in,
        move_out: fields.move_out || current.move_out,
        move_out_kind: fields.move_out ? "fixed" : current.move_out_kind,
        rent_warm: fields.rent_warm === null ? current.rent_warm : String(fields.rent_warm),
        rent_kalt: fields.rent_kalt === null ? current.rent_kalt : String(fields.rent_kalt),
        deposit: fields.deposit === null ? current.deposit : String(fields.deposit),
        anmeldung:
          fields.anmeldung === "unknown" ? current.anmeldung : (fields.anmeldung as Anmeldung),
        room_type:
          fields.room_type === "unknown" ? current.room_type : (fields.room_type as RoomType),
        size_sqm: size === null ? current.size_sqm : String(size),
        furnished: fields.furnished === null ? current.furnished : fields.furnished,
        language: fields.language,
      }));
      setLanguageTouched(true);
      toast.success(t("post.autoFilled"));
    } catch {
      toast.error(t("post.autoFillFailed"));
    } finally {
      setFilling(false);
    }
  };

  const addFiles = (files: FileList | null) => {
    if (!files) return;
    const incoming = Array.from(files);
    const accepted = incoming.filter(isPhotoFile);
    if (accepted.length !== incoming.length) {
      toast.error(t("post.photoHint"));
    }
    setPhotos((current) => [...current, ...accepted].slice(0, MAX_PHOTOS));
  };

  const submit = async () => {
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

    // A guest keeps everything: the draft is saved and waits behind the sign-up.
    if (!user.id) {
      askToSignUp();
      return;
    }

    setBusy("saving");
    try {
      const paths: string[] = [];
      for (const file of photos) {
        const path = photoPath(user.id, file);
        const { error: uploadError } = await supabase.storage
          .from(PHOTO_BUCKET)
          .upload(path, file, { contentType: file.type, upsert: false });
        if (uploadError) {
          toast.error(t("post.errorGeneral"));
          setBusy("idle");
          return;
        }
        paths.push(path);
      }

      const row: Record<string, unknown> = {
        owner_id: user.id,
        ...listingFieldsRow(form, { photos: paths, proxyPoster }),
        furnished: form.furnished,
        visibility: "all",
      };

      // A database still before migration 0009/0010/0007/0008 keeps the rest of
      // the post instead of losing it over a column that is not there yet.
      let { data: created, error } = await supabase
        .from("listings")
        .insert(row as never)
        .select("id")
        .single();
      if (error && /move_out_kind/i.test(error.message)) {
        delete row["move_out_kind"];
        ({ data: created, error } = await supabase
          .from("listings")
          .insert(row as never)
          .select("id")
          .single());
      }
      if (error && /size_sqm/i.test(error.message)) {
        delete row["size_sqm"];
        ({ data: created, error } = await supabase
          .from("listings")
          .insert(row as never)
          .select("id")
          .single());
      }
      if (error && /price_unit/i.test(error.message)) {
        delete row["price_unit"];
        ({ data: created, error } = await supabase
          .from("listings")
          .insert(row as never)
          .select("id")
          .single());
      }
      if (error && /external_contact/i.test(error.message)) {
        delete row["external_contact"];
        ({ data: created, error } = await supabase
          .from("listings")
          .insert(row as never)
          .select("id")
          .single());
      }
      if (error && /only_original_language/i.test(error.message)) {
        // No migration 0021 yet: the room is published and translated as before.
        delete row["only_original_language"];
        ({ data: created, error } = await supabase
          .from("listings")
          .insert(row as never)
          .select("id")
          .single());
      }

      if (error || !created) {
        toast.error(t("post.errorGeneral"));
        setBusy("idle");
        return;
      }

      // The listing is live: the draft has done its job.
      clearDraft();
      await queryClient.invalidateQueries({ queryKey: listingsQuery.queryKey });

      // Saved-search emails go out in the background; the room is already live and a
      // mail problem must never stand between the poster and their listing.
      void notifyNewListing({ data: { id: created.id } }).catch(() => {});

      // The pass the host armed while writing is spent now that the room exists.
      if (boostArmed) {
        const pass = await takeLaunchPass(created.id);
        if (pass.ok) {
          toast.success(
            t("launch.passApplied", {
              date: pass.featuredUntil ? boostEndLabel(pass.featuredUntil, lang) : "",
            }),
          );
        } else {
          toast.error(t(passProblemKey(pass)));
        }
      }

      // Translating is a nicety: the listing is already live if it fails. A
      // room the host keeps in their own language is never translated, so the
      // first toast is the only one.
      if (form.only_original_language) {
        toast.success(t("post.success"), {
          description: t("post.onlyOriginalSaved", { lang: LANG_NATIVE[form.language] }),
        });
      } else {
        setBusy("translating");
        toast.success(t("post.success"), { description: t("post.translating") });
        try {
          const translated = await translateListing({ data: { id: created.id } });
          toast[translated.ok ? "success" : "error"](
            translated.ok ? t("post.translated") : t("post.translateFailed"),
          );
        } catch {
          toast.error(t("post.translateFailed"));
        }
      }

      await queryClient.invalidateQueries({ queryKey: listingsQuery.queryKey });
      await navigate({ to: "/listings/$id", params: { id: created.id } });
    } finally {
      setBusy("idle");
    }
  };

  const submitting = busy !== "idle";

  return (
    <div className="mx-auto max-w-3xl px-4 pb-28 py-6 text-white sm:px-6 md:pb-8">
      <div className="mb-5 space-y-1">
        <h1 className="text-2xl font-semibold tracking-[-0.03em] sm:text-3xl">{t("post.title")}</h1>
        <p className="text-sm text-white/65">{t("post.subtitle")}</p>
      </div>

      <section className="rounded-2xl bg-card p-4 text-card-foreground shadow-card">
        <label className="block space-y-2">
          <span className="text-base font-semibold">{t("post.pasteLabel")}</span>
          <textarea
            className="min-h-32 w-full rounded-lg border border-input bg-card p-3 text-base focus-visible:outline-2 focus-visible:outline-ring sm:text-sm"
            placeholder={t("post.pastePlaceholder")}
            maxLength={6000}
            value={pasted}
            onChange={(event) => setPasted(event.target.value)}
          />
        </label>
        <p className="mt-2 text-sm text-ink-soft">{t("post.pasteHint")}</p>
        <Button
          type="button"
          className="mt-3 h-11 w-full sm:w-auto"
          onClick={() => void autoFill()}
          disabled={filling || pasted.trim().length === 0}
        >
          {filling ? (
            <Loader2 className="animate-spin" aria-hidden="true" />
          ) : (
            <Sparkles aria-hidden="true" />
          )}
          {filling ? t("post.autoFilling") : t("post.autoFill")}
        </Button>
      </section>

      <form
        className="mt-5 space-y-5"
        onSubmit={(event) => {
          event.preventDefault();
          void submit();
        }}
      >
        {/* The furnished switch is hidden on purpose: every room on 쯔비홈 is
            furnished, so the form no longer asks. `form.furnished` stays true
            and the column keeps its database default for other clients. */}
        <ListingFields
          values={form}
          onChange={(patch) => setForm((current) => ({ ...current, ...patch }))}
          proxyPoster={proxyPoster}
          onLanguagePicked={() => setLanguageTouched(true)}
        />

        <PostBoostOffer userId={user.id} armed={boostArmed} onArmedChange={setBoostArmed} />

        <section className="space-y-3 rounded-2xl bg-card p-4 text-card-foreground shadow-card">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-semibold">{t("post.fieldPhotos")}</h2>
            {photos.length > 0 && (
              <span className="text-sm text-muted-foreground">
                {t("post.photosSelected", { n: photos.length })}
              </span>
            )}
          </div>

          <div className="flex flex-wrap gap-2">
            {previews.map((url, index) => (
              <div
                key={url}
                className="relative size-20 overflow-hidden rounded-lg border border-border"
              >
                <img src={url} alt="" className="size-full object-cover" />
                <button
                  type="button"
                  aria-label={t("post.photoRemove")}
                  onClick={() => setPhotos((current) => current.filter((_, i) => i !== index))}
                  className="absolute right-0.5 top-0.5 grid size-6 place-items-center rounded-full bg-foreground/80 text-background"
                >
                  <X className="size-3.5" aria-hidden="true" />
                </button>
              </div>
            ))}
            {photos.length < MAX_PHOTOS && (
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

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <Button
            type="submit"
            size="lg"
            disabled={submitting}
            className="h-12 w-full sm:h-10 sm:w-auto sm:min-w-40"
          >
            {submitting && <Loader2 className="animate-spin" aria-hidden="true" />}
            {busy === "saving"
              ? t("post.submitting")
              : busy === "translating"
                ? t("post.translating")
                : t("post.submit")}
          </Button>
          <p className="text-sm text-muted-foreground">
            {user.id ? t("post.free") : t("post.draftSaved")}
          </p>
        </div>
      </form>
    </div>
  );
}
