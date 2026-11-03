import { describe, it, expect, vi, beforeEach } from "vitest";

const { getUser, dbSelect, dbDelete, deleteAuthUser, subscriptionsCancel } = vi.hoisted(() => ({
  getUser: vi.fn(),
  dbSelect: vi.fn(),
  dbDelete: vi.fn().mockResolvedValue(true),
  deleteAuthUser: vi.fn().mockResolvedValue(true),
  subscriptionsCancel: vi.fn(),
}));

vi.mock("@/lib/supabase/server", () => ({
  isConfigured: true,
  createClient: vi.fn().mockResolvedValue({ auth: { getUser } }),
}));

vi.mock("@/lib/supabaseAdmin", () => ({
  dbSelect,
  dbDelete,
  deleteAuthUser,
  dbPatch: vi.fn(),
  dbInsert: vi.fn(),
}));

vi.mock("@/lib/stripe", () => ({
  stripe: { subscriptions: { cancel: subscriptionsCancel } },
  appUrl: () => "https://app.power-flow.eu",
}));

import { DELETE } from "./route";

const RESULT_TABLES = ["acsi_results", "csai_results", "das_results", "sat_results"];

describe("DELETE /api/me", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    dbDelete.mockResolvedValue(true);
    deleteAuthUser.mockResolvedValue(true);
  });

  it("requires auth", async () => {
    getUser.mockResolvedValue({ data: { user: null } });

    const res = await DELETE();

    expect(res.status).toBe(401);
    expect(deleteAuthUser).not.toHaveBeenCalled();
  });

  it("deletes only the caller's own account from the non-cascading result tables, then the auth user", async () => {
    getUser.mockResolvedValue({ data: { user: { id: "u1" } } });
    dbSelect.mockResolvedValue([{ stripe_subscription_id: null, stripe_coach_sub_id: null }]);

    const res = await DELETE();

    expect(res.status).toBe(200);
    for (const table of RESULT_TABLES) {
      expect(dbDelete).toHaveBeenCalledWith(table, { user_id: "u1" });
    }
    expect(deleteAuthUser).toHaveBeenCalledWith("u1");
    expect(deleteAuthUser).not.toHaveBeenCalledWith("someone-else");
  });

  it("cancels the athlete's own Stripe subscription before deleting", async () => {
    getUser.mockResolvedValue({ data: { user: { id: "u1" } } });
    dbSelect.mockResolvedValue([{ stripe_subscription_id: "sub_athlete", stripe_coach_sub_id: null }]);

    await DELETE();

    expect(subscriptionsCancel).toHaveBeenCalledWith("sub_athlete");
    expect(deleteAuthUser).toHaveBeenCalledWith("u1");
  });

  it("also cancels an active coach subscription", async () => {
    getUser.mockResolvedValue({ data: { user: { id: "coach1" } } });
    dbSelect.mockResolvedValue([{ stripe_subscription_id: null, stripe_coach_sub_id: "sub_coach" }]);

    await DELETE();

    expect(subscriptionsCancel).toHaveBeenCalledWith("sub_coach");
  });

  it("returns 500 and does not report success when the auth user delete fails", async () => {
    getUser.mockResolvedValue({ data: { user: { id: "u1" } } });
    dbSelect.mockResolvedValue([{ stripe_subscription_id: null, stripe_coach_sub_id: null }]);
    deleteAuthUser.mockResolvedValue(false);

    const res = await DELETE();

    expect(res.status).toBe(500);
  });
});
