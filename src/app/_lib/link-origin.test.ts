import { describe, expect, it } from "vitest";
import { linkOrigin } from "./link-origin";

const deployment = { forwardedHost: "infomapper-app-dev-abc123-team.vercel.app", host: "infomapper-app-dev-abc123-team.vercel.app", forwardedProto: "https" };
const BRANCH = "infomapper-app-dev-git-dev-team.vercel.app";

describe("linkOrigin (fix/links-branch-address)", () => {
  it("a preview with the branch address: the branch's address, whatever deployment was asked", () => {
    expect(linkOrigin({ vercelEnv: "preview", branchUrl: BRANCH, ...deployment })).toBe(`https://${BRANCH}`);
  });

  it("a preview never takes a foreign host from the headers while the branch address is known", () => {
    expect(linkOrigin({ vercelEnv: "preview", branchUrl: BRANCH, forwardedHost: "evil.example", host: "evil.example", forwardedProto: "http" }))
      .toBe(`https://${BRANCH}`);
  });

  it("a preview without the variable (or with an unusable one): the request's own address, as before", () => {
    expect(linkOrigin({ vercelEnv: "preview", ...deployment })).toBe(`https://${deployment.host}`);
    expect(linkOrigin({ vercelEnv: "preview", branchUrl: "", ...deployment })).toBe(`https://${deployment.host}`);
    expect(linkOrigin({ vercelEnv: "preview", branchUrl: "https://x.vercel.app/path", ...deployment })).toBe(`https://${deployment.host}`);
  });

  it("outside a preview the branch address is not used", () => {
    expect(linkOrigin({ vercelEnv: "production", branchUrl: BRANCH, ...deployment })).toBe(`https://${deployment.host}`);
    expect(linkOrigin({ branchUrl: BRANCH, host: "localhost:3000" })).toBe("http://localhost:3000");
  });

  it("locally and on dev:pg: the request's own address", () => {
    expect(linkOrigin({ host: "localhost:3000" })).toBe("http://localhost:3000");
    expect(linkOrigin({ host: "127.0.0.1:3200" })).toBe("http://127.0.0.1:3200");
    expect(linkOrigin({})).toBe("http://localhost:3000");
  });
});
