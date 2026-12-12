import { describe, expect, it } from "vitest";

import { brokerRedirectUrl } from "@/routes/~oauth/initiate";

describe("brokerRedirectUrl", () => {
  it("forwards every OAuth parameter to Lovable's broker and adds the project", () => {
    const target = new URL(
      brokerRedirectUrl(
        "https://getzwi.de/~oauth/initiate?provider=google&redirect_uri=" +
          encodeURIComponent("https://getzwi.de/auth") +
          "&state=0123abcd",
      ),
    );
    expect(target.origin).toBe("https://oauth.lovable.app");
    expect(target.pathname).toBe("/initiate");
    expect(target.searchParams.get("provider")).toBe("google");
    expect(target.searchParams.get("redirect_uri")).toBe("https://getzwi.de/auth");
    expect(target.searchParams.get("state")).toBe("0123abcd");
    expect(target.searchParams.get("project_id")).toBe("lovp_279c2zd4yk8cbbsarkpnem5sdj");
    expect(target.searchParams.get("project_env")).toBe("dev");
  });

  it("keeps a caller-supplied project_id and project_env", () => {
    const target = new URL(
      brokerRedirectUrl(
        "https://getzwi.de/~oauth/initiate?provider=google&project_id=other&project_env=prod",
      ),
    );
    expect(target.searchParams.getAll("project_id")).toEqual(["other"]);
    expect(target.searchParams.getAll("project_env")).toEqual(["prod"]);
  });

  it("passes the iframe response_mode through untouched", () => {
    const target = new URL(
      brokerRedirectUrl(
        "https://getzwi.de/~oauth/initiate?provider=google&response_mode=web_message&state=abc",
      ),
    );
    expect(target.searchParams.get("response_mode")).toBe("web_message");
  });
});
