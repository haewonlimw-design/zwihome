import { describe, expect, it } from "vitest";

import { authTarget, currentPath, safeRedirect } from "@/lib/return-path";

/**
 * The way back from the sign-in screen: a visitor who tapped the heart or
 * "message the host" on a room returns to that room, and a crafted link cannot
 * send them somewhere else after they sign in.
 */

describe("the path a member comes back to", () => {
  it("keeps a room's address with its language and filters", () => {
    expect(safeRedirect("/listings/3f1c?lang=ko")).toBe("/listings/3f1c?lang=ko");
    expect(safeRedirect("/?city=Berlin&max=700")).toBe("/?city=Berlin&max=700");
    expect(safeRedirect("/admin")).toBe("/admin");
  });

  it("reads the page the browser is on, search and all", () => {
    expect(currentPath({ pathname: "/listings/abc", search: "?lang=de" })).toBe(
      "/listings/abc?lang=de",
    );
    expect(currentPath({ pathname: "/listings/abc", search: "" })).toBe("/listings/abc");
    expect(currentPath(undefined)).toBe("/");
  });

  it("refuses anything that is not a path inside Zwihome", () => {
    // Two slashes or a backslash after the first one mean another site, even
    // though the string begins with "/".
    expect(safeRedirect("//evil.example/room")).toBeUndefined();
    expect(safeRedirect("/\\evil.example")).toBeUndefined();
    expect(safeRedirect("https://evil.example")).toBeUndefined();
    expect(safeRedirect("javascript:alert(1)")).toBeUndefined();
    expect(safeRedirect("/rooms\\..\\evil")).toBeUndefined();
    expect(safeRedirect("/ok\nHost: evil.example")).toBeUndefined();
    expect(safeRedirect(`/${"a".repeat(400)}`)).toBeUndefined();
    expect(safeRedirect(undefined)).toBeUndefined();
    expect(safeRedirect("")).toBeUndefined();
    expect(safeRedirect("listings/abc")).toBeUndefined();
  });

  it("lands on the room, and never back on the sign-in screen itself", () => {
    expect(authTarget("/listings/3f1c?lang=ko")).toBe("/listings/3f1c?lang=ko");
    expect(authTarget("/auth")).toBe("/");
    expect(authTarget("/auth?mode=signup")).toBe("/");
    expect(authTarget(undefined)).toBe("/");
    expect(authTarget("//evil.example")).toBe("/");
  });
});
