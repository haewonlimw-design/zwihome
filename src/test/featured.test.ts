import { describe, expect, it } from "vitest";

import {
  FEATURED_DAYS,
  FEATURED_PRICE_EUR,
  LAUNCH_HOST_LIMIT,
  LAUNCH_PASSES_PER_HOST,
  boostEndLabel,
  canUsePass,
  featuredFirst,
  isFeatured,
  launchClosedFor,
  launchOpen,
  passProblemKey,
  readLaunchStatus,
  readTakePassResult,
} from "@/lib/featured";

const NOW = Date.parse("2026-12-11T12:00:00Z");

describe("launch numbers", () => {
  it("quotes €5 a week and two passes for 30 hosts", () => {
    expect(FEATURED_PRICE_EUR).toBe(5);
    expect(FEATURED_DAYS).toBe(7);
    expect(LAUNCH_HOST_LIMIT).toBe(30);
    expect(LAUNCH_PASSES_PER_HOST).toBe(2);
  });

  it("closes after 31 December 2026", () => {
    expect(launchOpen(Date.parse("2026-12-31T22:00:00Z"))).toBe(true);
    expect(launchOpen(Date.parse("2027-01-02T00:00:00Z"))).toBe(false);
  });
});

describe("readLaunchStatus", () => {
  it("reads the RPC answer and counts the seats left", () => {
    const status = readLaunchStatus({
      host_limit: 30,
      hosts_claimed: 7,
      per_host: 2,
      mine_claimed: false,
      mine_used: 1,
    });
    expect(status.seatsLeft).toBe(23);
    expect(status.mineLeft).toBe(1);
    expect(status.mineUsed).toBe(1);
    expect(status.mineClaimed).toBe(false);
    expect(status.mineExcluded).toBeNull();
  });

  it("keeps a signed-out viewer without passes", () => {
    const status = readLaunchStatus({ hosts_claimed: 3, mine_used: null, mine_claimed: null });
    expect(status.mineUsed).toBeNull();
    expect(status.mineLeft).toBeNull();
    expect(status.mineClaimed).toBeNull();
    expect(status.seatsLeft).toBe(27);
  });

  it("counts hosts who were given a pass without spending it yet", () => {
    // Three hosts joined the event and none has tapped a pass: the roster, not
    // the pass ledger, is what closes the 30 places.
    const status = readLaunchStatus({ hosts_claimed: 3, mine_used: null });
    expect(status.seatsLeft).toBe(27);
  });

  it("accepts a JSON string and falls back on nonsense", () => {
    expect(readLaunchStatus('{"hosts_claimed":30}').seatsLeft).toBe(0);
    expect(readLaunchStatus(null).hostLimit).toBe(30);
    expect(readLaunchStatus("not json").seatsLeft).toBe(30);
  });

  it("reads a spent pass", () => {
    const result = readTakePassResult({
      ok: true,
      featured_until: "2026-12-25T12:00:00Z",
      mine_used: 2,
      per_host: 2,
      hosts_claimed: 9,
      host_limit: 30,
    });
    expect(result.ok).toBe(true);
    expect(result.mineLeft).toBe(0);
    expect(result.featuredUntil).toBe("2026-12-25T12:00:00Z");
    expect(result.seatsLeft).toBe(21);
  });

  it("names why a pass was refused", () => {
    expect(readTakePassResult({ ok: false, reason: "sold_out" }).seatsLeft).toBe(0);
    expect(passProblemKey(readTakePassResult({ ok: false, reason: "used_all" }))).toBe(
      "launch.passNone",
    );
    expect(passProblemKey(readTakePassResult({ ok: false, reason: "sold_out" }))).toBe(
      "launch.passSoldOut",
    );
    // An operator or test account is refused by the database; its screen only
    // says the pass did not go through, with no wording about operator accounts.
    expect(passProblemKey(readTakePassResult({ ok: false, reason: "internal" }))).toBe(
      "launch.passError",
    );
    expect(passProblemKey(readTakePassResult({ ok: false, reason: "not_owner" }))).toBe(
      "launch.signIn",
    );
    expect(passProblemKey(readTakePassResult({ ok: false, reason: "error" }))).toBe(
      "launch.passError",
    );
  });
});

describe("who may spend a launch pass", () => {
  const base = readLaunchStatus({ host_limit: 30, hosts_claimed: 5, per_host: 2 });

  it("lets a claimed host spend while passes are left", () => {
    const status = { ...base, mineClaimed: true, mineUsed: 0, mineLeft: 2 };
    expect(canUsePass(status)).toBe(true);
  });

  it("keeps a claimed host's passes after the 30th place goes", () => {
    const status = { ...base, hostsClaimed: 30, seatsLeft: 0, mineClaimed: true, mineLeft: 1 };
    expect(canUsePass(status)).toBe(true);
    expect(launchClosedFor(status)).toBe(false);
  });

  it("refuses a host without a seat once the roster is full", () => {
    const status = { ...base, hostsClaimed: 30, seatsLeft: 0, mineClaimed: false, mineLeft: 2 };
    expect(canUsePass(status)).toBe(false);
    expect(launchClosedFor(status)).toBe(true);
  });

  it("leaves operator accounts and signed-out viewers out", () => {
    expect(canUsePass({ ...base, mineClaimed: false, mineLeft: 2, mineExcluded: true })).toBe(
      false,
    );
    expect(canUsePass({ ...base, mineClaimed: null, mineLeft: null })).toBe(false);
    expect(canUsePass(undefined)).toBe(false);
    expect(canUsePass({ ...base, mineClaimed: true, mineLeft: 0 })).toBe(false);
  });
});

describe("isFeatured", () => {
  it("is on until its moment passes", () => {
    expect(isFeatured({ featured_until: "2026-12-18T12:00:00Z" }, NOW)).toBe(true);
    expect(isFeatured({ featured_until: "2026-12-01T12:00:00Z" }, NOW)).toBe(false);
    expect(isFeatured({ featured_until: null }, NOW)).toBe(false);
    expect(isFeatured({ featured_until: "not a date" }, NOW)).toBe(false);
  });
});

describe("featuredFirst", () => {
  const room = (id: string, until: string | null, created: string) => ({
    id,
    featured_until: until,
    created_at: created,
  });

  it("lifts boosted rooms above newer unboosted ones", () => {
    const rooms = [
      room("new", null, "2026-12-10T00:00:00Z"),
      room("old", null, "2026-12-01T00:00:00Z"),
      room("boosted", "2027-01-01T00:00:00Z", "2026-11-01T00:00:00Z"),
    ];
    expect(featuredFirst(rooms, NOW).map((r) => r.id)).toEqual(["boosted", "new", "old"]);
  });

  it("keeps the newest first inside each group and leaves an expired boost in place", () => {
    const rooms = [
      room("a", null, "2026-12-01T00:00:00Z"),
      room("b", "2026-11-30T00:00:00Z", "2026-12-05T00:00:00Z"),
      room("c", null, "2026-12-08T00:00:00Z"),
    ];
    expect(featuredFirst(rooms, NOW).map((r) => r.id)).toEqual(["c", "b", "a"]);
  });

  it("does not mutate the list it is given", () => {
    const rooms = [room("x", null, "2026-12-01T00:00:00Z")];
    const sorted = featuredFirst(rooms, NOW);
    expect(sorted).not.toBe(rooms);
    expect(sorted).toEqual(rooms);
  });
});

describe("boostEndLabel", () => {
  it("writes the day a boost runs out", () => {
    expect(boostEndLabel("2026-12-25T12:00:00Z", "en")).toContain("25");
    expect(boostEndLabel("2026-12-25T12:00:00Z", "ko")).toContain("12");
    expect(boostEndLabel("nonsense", "en")).toBe("");
  });
});
