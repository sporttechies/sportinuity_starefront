"use client";

/* eslint-disable @next/next/no-img-element */
import { FormEvent, Suspense, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Camera, IdCard, Pencil, Plus, Trash2 } from "lucide-react";
import {
  addPlayer,
  deletePlayer,
  getRoster,
  getTeamProfile,
  openPlayerDocument,
  submitRoster,
  updatePlayer,
  type Player,
  type Roster,
  type TeamProfile,
} from "../lib/api";
import { shrinkImage } from "../lib/image";
import { useTeamSession } from "../lib/use-team-session";
import { formatDateTime } from "../lib/format";
import SiteHeader from "../components/site-header";
import SiteFooter from "../components/site-footer";

const inputClass =
  "mt-2 h-12 w-full rounded-xl border border-slate-200 bg-white px-3 text-base font-normal outline-none transition focus:border-[#007cc2] focus:ring-4 focus:ring-[#007cc2]/15 disabled:opacity-70";

function safeNext(value: string | null) {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.includes("\\"))
    return "/manage-request";
  return value;
}

const USE_OF_DATA =
  "the collection of their information and the publication of their names, photos and match statistics. Dates of birth are used only to check age eligibility and are never shown publicly.";

const STATUS_LABELS: Record<Roster["status"], string> = {
  draft: "Not submitted yet",
  submitted: "Waiting for review",
  approved: "Approved",
  changes_requested: "Changes requested",
};

/** Guardian consent only where players are minors; adults consent for themselves. */
function consentText(ageCategory: string | null) {
  const under = /^Under (\d+)/.exec(ageCategory || "");
  const age = under ? Number(under[1]) : null;
  if (age !== null && age < 18)
    return `I confirm that the parents or guardians of every player listed have agreed to ${USE_OF_DATA}`;
  if (age !== null) // e.g. Under 20 can include players under 18
    return `I confirm that every player listed has agreed to ${USE_OF_DATA} For any player under 18, their parent or guardian has agreed too.`;
  return `I confirm that every player listed has agreed to ${USE_OF_DATA}`;
}

function UploadBox({
  label,
  hint,
  icon: Icon,
  preview,
  savedNote,
  onPick,
  onError,
  disabled,
}: {
  label: string;
  hint: string;
  icon: typeof Camera;
  preview: string | null;
  savedNote?: string;
  onPick: (file: File) => void;
  onError: (message: string) => void;
  disabled?: boolean;
}) {
  const ref = useRef<HTMLInputElement>(null);
  return (
    <div className="w-40 shrink-0 text-center">
      <p className="text-sm font-bold">{label}</p>
      <button
        type="button"
        disabled={disabled}
        onClick={() => ref.current?.click()}
        className="mt-2 flex aspect-[4/5] w-full items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed border-[#7ab8dc] bg-[#f3f9fd] transition hover:bg-[#e3f1fa] disabled:opacity-60"
      >
        {preview ? (
          <img src={preview} alt="" className="size-full object-cover" />
        ) : (
          <Icon className="size-9 text-slate-400" aria-hidden="true" />
        )}
      </button>
      <button
        type="button"
        disabled={disabled}
        onClick={() => ref.current?.click()}
        className="mt-2 text-sm font-black text-[#007cc2] hover:underline"
      >
        {preview || savedNote ? "Change" : "Upload"}
      </button>
      <p className="text-xs text-slate-500">{savedNote || hint}</p>
      <input
        ref={ref}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (!file) return;
          if (!/^image\/(png|jpe?g|webp)$/.test(file.type))
            return onError("Use a JPG, PNG or WEBP image.");
          onPick(file);
        }}
      />
    </div>
  );
}

function PlayerForm({
  index,
  initial,
  onSaved,
  onCancel,
}: {
  index: number;
  initial?: Player;
  onSaved: (p: Player) => void;
  onCancel?: () => void;
}) {
  const [photo, setPhoto] = useState<string | null>(null);
  const [document, setDocument] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const today = new Date().toISOString().slice(0, 10);

  async function pick(file: File, kind: "photo" | "document") {
    setError("");
    try {
      const data =
        kind === "photo"
          ? await shrinkImage(file, { max: 600, quality: 0.85 })
          : await shrinkImage(file, { max: 1600, quality: 0.8 });
      if (kind === "photo") setPhoto(data);
      else setDocument(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not read that image.");
    }
  }

  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    if (!initial && !photo) return setError("Add the player's photo.");
    setBusy(true);
    setError("");
    const body = {
      fullName: String(form.get("fullName")).trim(),
      dateOfBirth: String(form.get("dateOfBirth") || ""),
      jerseyNumber: String(form.get("jerseyNumber") || "").trim(),
      position: String(form.get("position") || "").trim(),
      ...(photo ? { photo } : {}),
      ...(document ? { document } : {}),
    };
    try {
      onSaved(initial ? await updatePlayer(initial.id, body) : await addPlayer(body));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save this player.");
      setBusy(false);
    }
  }

  return (
    <form
      onSubmit={save}
      className="rounded-3xl border border-[#cfe6f4] bg-[#f9fcfe] p-4 sm:p-6"
    >
      <p className="text-lg font-black text-[#007cc2]">
        {initial ? `Edit ${initial.fullName}` : `Player ${index}`}
      </p>
      <div className="mt-4 flex flex-wrap gap-6">
        <UploadBox
          label="Player photo *"
          hint="JPG, PNG or WEBP"
          icon={Camera}
          preview={photo ?? initial?.photoUrl ?? null}
          onPick={(f) => pick(f, "photo")}
          onError={setError}
          disabled={busy}
        />
        <UploadBox
          label="Birth certificate or passport (optional)"
          hint="JPG, PNG or WEBP"
          icon={IdCard}
          preview={document}
          savedNote={!document && initial?.hasDocument ? "Saved. Upload to replace." : undefined}
          onPick={(f) => pick(f, "document")}
          onError={setError}
          disabled={busy}
        />
        <div className="grid min-w-[16rem] flex-1 content-start gap-4 sm:grid-cols-2">
          <label className="text-sm font-bold sm:col-span-2">
            Player name *
            <input
              required
              name="fullName"
              defaultValue={initial?.fullName}
              minLength={2}
              maxLength={120}
              disabled={busy}
              className={inputClass}
            />
          </label>
          <label className="text-sm font-bold">
            Date of birth
            <input
              type="date"
              name="dateOfBirth"
              defaultValue={initial?.dateOfBirth ?? ""}
              min="1950-01-01"
              max={today}
              disabled={busy}
              className={inputClass}
            />
          </label>
          <label className="text-sm font-bold">
            Jersey No.
            <input
              name="jerseyNumber"
              defaultValue={initial?.jerseyNumber ?? ""}
              maxLength={3}
              inputMode="numeric"
              disabled={busy}
              className={inputClass}
            />
          </label>
          <label className="text-sm font-bold">
            Position
            <input
              name="position"
              defaultValue={initial?.position ?? ""}
              maxLength={40}
              disabled={busy}
              className={inputClass}
            />
          </label>
        </div>
      </div>
      {error && (
        <p role="alert" className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
          {error}
        </p>
      )}
      <div className="mt-5 flex flex-wrap gap-3">
        <button
          type="submit"
          disabled={busy}
          className="rounded-xl bg-[#007cc2] px-6 py-2.5 font-bold text-white transition hover:bg-[#006ba8] focus:outline-none focus-visible:ring-4 focus-visible:ring-[#007cc2]/30 disabled:opacity-60"
        >
          {busy ? "Saving…" : initial ? "Save changes" : "Save player"}
        </button>
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            disabled={busy}
            className="rounded-xl border border-slate-300 px-6 py-2.5 font-bold hover:bg-slate-50"
          >
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}

function RosterPage() {
  const params = useSearchParams();
  const next = safeNext(params.get("next"));
  const { ready, user } = useTeamSession();
  const [profile, setProfile] = useState<TeamProfile | null>(null);
  const [roster, setRoster] = useState<Roster | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState<"idle" | "new" | string>("idle"); // player id when editing
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const p = await getTeamProfile();
      setProfile(p);
      if (p.isTeamSport) {
        const r = await getRoster();
        setRoster(r);
        if (r.players.length === 0) setMode("new");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load your squad.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (ready && user) load();
  }, [ready, user, load]);

  const players = roster?.players ?? [];
  const full = roster ? players.length >= roster.limit : false;

  // Editing after submission reopens the squad on the server, so pick up the new status.
  async function refreshStatus() {
    try {
      const r = await getRoster();
      setRoster((cur) => (cur ? { ...cur, status: r.status, reviewNote: r.reviewNote, reviewedAt: r.reviewedAt, submittedAt: r.submittedAt } : cur));
    } catch {
      /* the badge will catch up on the next load */
    }
  }

  function saved(p: Player) {
    setRoster((r) =>
      r
        ? {
            ...r,
            players: r.players.some((x) => x.id === p.id)
              ? r.players.map((x) => (x.id === p.id ? p : x))
              : [...r.players, p],
          }
        : r,
    );
    setMode("idle");
    refreshStatus();
  }

  async function remove(p: Player) {
    if (!window.confirm(`Remove ${p.fullName} from the squad?`)) return;
    setError("");
    try {
      await deletePlayer(p.id);
      setRoster((r) => (r ? { ...r, players: r.players.filter((x) => x.id !== p.id) } : r));
      refreshStatus();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not remove the player.");
    }
  }

  async function viewDocument(p: Player) {
    setError("");
    try {
      await openPlayerDocument(p.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not open the document.");
    }
  }

  async function submit() {
    setBusy(true);
    setError("");
    try {
      const result = await submitRoster();
      setRoster((r) => (r ? { ...r, submittedAt: result.submittedAt, status: result.status, reviewNote: null, reviewedAt: null } : r));
      setConsent(false);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not submit.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#f4f7f8] text-[#102331]">
      <SiteHeader />
      {user && profile && roster ? (
        <div className="bg-[#007cc2] px-4 py-8 text-white sm:px-9">
          <div className="mx-auto flex max-w-4xl flex-wrap items-end justify-between gap-5">
            <div className="min-w-0">
              <p className="text-xs font-bold uppercase tracking-[.18em] text-[#d0ee27]">
                Team squad
              </p>
              <h1 className="mt-2 truncate text-3xl font-black tracking-tight sm:text-4xl">
                {profile.name}
              </h1>
              <p className="mt-2 text-white/85">
                {[profile.edition, profile.ageCategory, profile.coach.name && `Coach ${profile.coach.name}`]
                  .filter(Boolean)
                  .join(" · ") || "Add your age category and coach on the team profile."}
              </p>
              <Link
                href="/team-profile"
                className="mt-3 inline-block text-sm font-bold text-[#d0ee27] hover:underline"
              >
                Edit team details
              </Link>
            </div>
            <div className="flex flex-wrap gap-2 text-sm font-semibold">
              <span className="rounded-full bg-white/15 px-4 py-2">
                {players.length} / {roster.limit} players
              </span>
              <span
                className={`rounded-full px-4 py-2 ${
                  roster.status === "approved" || roster.status === "submitted"
                    ? "bg-[#d0ee27] font-black text-[#102331]"
                    : roster.status === "changes_requested"
                      ? "bg-[#fde8e8] font-black text-[#b42318]"
                      : "bg-white/15"
                }`}
              >
                {STATUS_LABELS[roster.status]}
              </span>
            </div>
          </div>
        </div>
      ) : null}
      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-9">
        {!(user && profile && roster) && (
          <>
            <Link href="/manage-request" className="text-sm font-bold text-[#007cc2] hover:underline">
              ← My requests
            </Link>
            <h1 className="mt-3 text-3xl font-black tracking-tight sm:text-4xl">Team squad</h1>
          </>
        )}

        {!ready || (user && loading) ? (
          <p className="mt-8 text-slate-500" aria-busy="true">Loading…</p>
        ) : !user ? (
          <div className="mt-6 rounded-2xl bg-white p-7 shadow-sm">
            <p className="font-semibold">Sign in to manage your squad.</p>
            <Link
              href="/team-login?next=/team-roster"
              className="mt-4 inline-block rounded-xl bg-[#007cc2] px-6 py-3 font-bold text-white hover:bg-[#006ba8]"
            >
              Go to team login
            </Link>
          </div>
        ) : !profile || !roster ? (
          <div className="mt-6 rounded-2xl bg-white p-7 shadow-sm">
            <p className="font-semibold">
              {profile && !profile.isTeamSport
                ? `${profile.sport} teams don't need a squad list.`
                : error || "Could not load your squad."}
            </p>
            <Link href={next} className="mt-4 inline-block font-bold text-[#007cc2] hover:underline">
              Continue
            </Link>
          </div>
        ) : (
          <div className="mt-4 space-y-6">
            {roster.status === "changes_requested" && (
              <div role="alert" className="rounded-2xl bg-[#fde8e8] p-5 text-[#b42318]">
                <p className="font-black">We need a few changes to your squad</p>
                {roster.reviewNote && <p className="mt-1 whitespace-pre-wrap text-sm">{roster.reviewNote}</p>}
                <p className="mt-2 text-sm">Update your players below, then submit the squad again.</p>
              </div>
            )}
            {roster.status === "submitted" && (
              <div role="status" className="rounded-2xl bg-[#fff9ec] p-5 text-[#7a5200]">
                <p className="font-black">Squad submitted. We&apos;re reviewing it.</p>
                <p className="mt-1 text-sm">
                  Sent on {roster.submittedAt ? formatDateTime(roster.submittedAt) : "—"}. We&apos;ll email you once it&apos;s approved or if we need changes.
                  If you change a player now, you&apos;ll need to submit again.
                </p>
                <Link href={next} className="mt-3 inline-block font-bold underline">
                  Continue
                </Link>
              </div>
            )}
            {roster.status === "approved" && (
              <div role="status" className="rounded-2xl bg-[#eaf5ee] p-5 text-[#1c673e]">
                <p className="font-black">Squad approved</p>
                <p className="mt-1 text-sm">
                  {roster.reviewedAt ? `Approved on ${formatDateTime(roster.reviewedAt)}. ` : ""}
                  {roster.reviewNote ? `Note from our team: ${roster.reviewNote} ` : ""}
                  If you change a player, you&apos;ll need to submit the squad again.
                </p>
                <Link href={next} className="mt-3 inline-block font-bold underline">
                  Continue
                </Link>
              </div>
            )}
            {roster.status === "draft" && roster.submittedAt && (
              <div role="status" className="rounded-2xl bg-[#fff9ec] p-5 text-[#7a5200]">
                <p className="font-black">You&apos;ve changed your squad since it was submitted</p>
                <p className="mt-1 text-sm">Submit it again below so we can review the latest version.</p>
              </div>
            )}

            <section className="rounded-3xl bg-white p-5 shadow-sm sm:p-6">
              <p className="text-sm font-bold uppercase tracking-widest text-[#17633e]">
                Roster
              </p>
              <h2 className="mt-1 text-2xl font-black">Players</h2>
              <p className="mt-2 text-sm text-slate-600">
                Every player needs a clear passport-size photo, printed on their ID card
                and checked at the gate. You can also add a clear photo of the
                player&apos;s birth certificate or passport page. It is optional, used only
                to verify their age, and never shown publicly.
              </p>

              {error && (
                <p role="alert" className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
                  {error}
                </p>
              )}

              <ul className="mt-5 space-y-3">
                {players.map((p, i) =>
                  mode === p.id ? (
                    <li key={p.id}>
                      <PlayerForm index={i + 1} initial={p} onSaved={saved} onCancel={() => setMode("idle")} />
                    </li>
                  ) : (
                    <li key={p.id} className="flex flex-wrap items-center gap-4 rounded-2xl border border-slate-200 bg-white p-3 transition hover:border-[#7ab8dc] sm:p-4">
                      {p.photoUrl ? (
                        <img src={p.photoUrl} alt="" className="size-16 rounded-xl object-cover" />
                      ) : (
                        <span className="size-16 rounded-xl bg-slate-100" />
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="font-black">
                          {i + 1}. {p.fullName}
                        </p>
                        <p className="text-sm text-slate-500">
                          {[p.jerseyNumber && `#${p.jerseyNumber}`, p.position, p.dateOfBirth && `Born ${p.dateOfBirth}`]
                            .filter(Boolean)
                            .join(" · ") || "No extra details"}
                        </p>
                      </div>
                      <div className="flex items-center gap-1 text-sm font-bold">
                        {p.hasDocument && (
                          <button type="button" onClick={() => viewDocument(p)} className="rounded-lg px-2.5 py-1.5 text-[#007cc2] hover:bg-slate-50">
                            Document
                          </button>
                        )}
                        <button type="button" onClick={() => setMode(p.id)} aria-label={`Edit ${p.fullName}`} className="rounded-lg p-2 text-slate-600 hover:bg-slate-50">
                          <Pencil className="size-4" />
                        </button>
                        <button type="button" onClick={() => remove(p)} aria-label={`Remove ${p.fullName}`} className="rounded-lg p-2 text-red-600 hover:bg-red-50">
                          <Trash2 className="size-4" />
                        </button>
                      </div>
                    </li>
                  ),
                )}
                {mode === "new" && !full && (
                  <li>
                    <PlayerForm
                      index={players.length + 1}
                      onSaved={saved}
                      onCancel={players.length ? () => setMode("idle") : undefined}
                    />
                  </li>
                )}
              </ul>

              {mode !== "new" && !full && (
                <button
                  type="button"
                  onClick={() => setMode("new")}
                  className="mt-4 flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-[#7ab8dc] py-4 text-lg font-black text-[#007cc2] transition hover:bg-[#f3f9fd]"
                >
                  <Plus className="size-5" /> Add player
                  <span className="rounded-full bg-[#e8f4fb] px-3 py-0.5 text-sm text-[#007cc2]">
                    {players.length} / {roster.limit}
                  </span>
                </button>
              )}
              {full && (
                <p className="mt-4 text-sm font-bold text-slate-500">
                  Squad is full ({roster.limit} / {roster.limit}).
                </p>
              )}
            </section>

            <section className="rounded-3xl bg-white p-5 shadow-sm sm:p-6">
              <p className="text-sm font-bold uppercase tracking-widest text-[#17633e]">
                Final step
              </p>
              <h2 className="mt-1 text-2xl font-black">Confirm &amp; submit</h2>
              <p className="mt-1 text-sm text-slate-500">
                Players added: {players.length} / {roster.limit}
              </p>
              <label className="mt-4 flex gap-3 rounded-2xl border border-[#cfe6f4] bg-[#f3f9fd] p-4 text-sm leading-6">
                <input
                  type="checkbox"
                  checked={consent}
                  onChange={(e) => setConsent(e.target.checked)}
                  className="mt-1 size-5 shrink-0 accent-[#007cc2]"
                />
                <span>{consentText(profile.ageCategory)}</span>
              </label>
              <button
                type="button"
                onClick={submit}
                disabled={!consent || players.length === 0 || busy || mode !== "idle" || roster.status === "submitted"}
                className="mt-4 h-14 w-full rounded-xl bg-[#d0ee27] text-base font-black uppercase tracking-wide text-[#102331] transition hover:bg-[#c1df1b] focus:outline-none focus-visible:ring-4 focus-visible:ring-[#d0ee27]/60 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {busy
                  ? "Submitting…"
                  : roster.status === "submitted"
                    ? "Waiting for our review"
                    : roster.status === "changes_requested"
                      ? "Resubmit squad"
                      : roster.submittedAt
                        ? "Submit again"
                        : "Submit registration"}
              </button>
              {mode !== "idle" && players.length > 0 && (
                <p className="mt-2 text-xs text-slate-500">Save or cancel the open player form first.</p>
              )}
              {!roster.submittedAt && (
                <Link href={next} className="mt-4 block text-center text-sm font-bold text-slate-500 hover:underline">
                  Skip for now, I&apos;ll add players later
                </Link>
              )}
            </section>
          </div>
        )}
      </main>
      <SiteFooter />
    </div>
  );
}

export default function TeamRosterPage() {
  return (
    <Suspense fallback={<main className="min-h-screen bg-[#f4f7f8]" aria-busy="true" />}>
      <RosterPage />
    </Suspense>
  );
}
