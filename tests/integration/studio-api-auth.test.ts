// @vitest-environment node
import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/auth/studio-context", () => ({
  getStudioApiContext: vi.fn().mockResolvedValue(null),
}));

import { GET as listClientsGet, POST as createClientPost } from "@/app/api/studio/clients/route";
import { GET as listProjectsGet } from "@/app/api/studio/projects/route";
import { PATCH as updateSubStatus } from "@/app/api/studio/submissions/[id]/status/route";
import { POST as retryJobPost } from "@/app/api/studio/integrations/jobs/[id]/retry/route";

describe("Studio API authentication enforcement", () => {
  it("returns 401 for unauthenticated requests to studio endpoints", async () => {
    const r1 = await listClientsGet(new Request("http://localhost/api/studio/clients"));
    const r2 = await createClientPost(
      new Request("http://localhost/api/studio/clients", {
        method: "POST",
        body: JSON.stringify({}),
      })
    );
    const r3 = await listProjectsGet();
    const r4 = await updateSubStatus(
      new Request("http://localhost/api/studio/submissions/550e8400-e29b-41d4-a716-446655440000/status", {
        method: "PATCH",
        body: JSON.stringify({ status: "reviewing" }),
      }),
      { params: Promise.resolve({ id: "550e8400-e29b-41d4-a716-446655440000" }) }
    );
    const r5 = await retryJobPost(
      new Request("http://localhost/api/studio/integrations/jobs/550e8400-e29b-41d4-a716-446655440000/retry", {
        method: "POST",
      }),
      { params: Promise.resolve({ id: "550e8400-e29b-41d4-a716-446655440000" }) }
    );

    expect(r1.status).toBe(401);
    expect(r2.status).toBe(401);
    expect(r3.status).toBe(401);
    expect(r4.status).toBe(401);
    expect(r5.status).toBe(401);
  });
});
