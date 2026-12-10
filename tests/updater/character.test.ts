// @vitest-environment jsdom
import { activeUpdate, activateUpdateHooks } from "../../src/updater/character";
import { DICTIONARY } from "../../src/config/_module";
import { setMockSettings } from "../_setup/foundryMocks";

interface ICapturedPost {
  url: string;
  body: Record<string, any>;
}

function makeSyncActor(overrides: Record<string, any> = {}): any {
  return foundry.utils.mergeObject({
    id: "actor-1",
    uuid: "Actor.actor-1",
    name: "Sync Hero",
    type: "character",
    flags: {
      ddbimporter: {
        dndbeyond: { characterId: "987654", campaign: { id: 42 } },
        activeUpdate: true,
        useLocalPatreonKey: false,
      },
    },
    system: {
      attributes: {
        hp: { value: 30, max: 45, temp: 5, tempmax: 0 },
        inspiration: false,
        death: { success: 1, failure: 2 },
        exhaustion: 2,
      },
      details: { xp: { value: 6500 } },
      currency: { pp: 1, gp: 25, ep: 0, sp: 10, cp: 4 },
      spells: {
        pact: { level: 3, value: 0, max: 2 },
        spell1: { value: 2, max: 4 },
        spell2: { value: 1, max: 3 },
      },
    },
    items: [],
  }, overrides);
}

function enableDynamicSync(policyOverrides: Record<string, any> = {}) {
  (game as any).user = { id: "gm-user-1", isGM: true };
  setMockSettings({
    "patreon-tier": "GOD",
    "beta-key": "test-beta-key",
    "cobalt-cookie": "test-cobalt",
    "cobalt-cookie-local": false,
    "campaign-id": "camp-42",
    "custom-proxy": false,
    "dynamic-sync": true,
    "dynamic-sync-user": "gm-user-1",
    "dynamic-sync-policy-hitpoints": true,
    "dynamic-sync-policy-currency": true,
    "dynamic-sync-policy-spells-slots": true,
    "dynamic-sync-policy-inspiration": true,
    "dynamic-sync-policy-deathsaves": true,
    "dynamic-sync-policy-xp": true,
    "dynamic-sync-policy-condition": true,
    ...policyOverrides,
  });
}

describe("updater/character activeUpdate", () => {
  const originalUser = (game as any).user;

  afterEach(() => {
    (game as any).user = originalUser;
  });

  it("requires an eligible Patreon tier, dynamic-sync enabled, and matching GM user", () => {
    enableDynamicSync();
    expect(activeUpdate()).toBe(true);

    setMockSettings({ "patreon-tier": "FREE" });
    expect(activeUpdate()).toBe(false);

    enableDynamicSync({ "dynamic-sync": false });
    expect(activeUpdate()).toBe(false);

    enableDynamicSync({ "dynamic-sync-user": "other-gm" });
    expect(activeUpdate()).toBe(false);

    enableDynamicSync();
    (game as any).user = { id: "gm-user-1", isGM: false };
    expect(activeUpdate()).toBe(false);
  });
});

describe("updater/character dynamic sync hooks", () => {
  const originalUser = (game as any).user;
  const registeredHooks = new Map<string, ((...args: any[]) => any)[]>();
  const posts: ICapturedPost[] = [];
  let fetchResponse: Record<string, any> = { success: true, message: "OK" };
  let fetchOk = true;
  let fetchStatus = 200;
  let originalFetch: typeof globalThis.fetch;

  beforeEach(() => {
    registeredHooks.clear();
    posts.length = 0;
    fetchResponse = { success: true, message: "OK" };
    fetchOk = true;
    fetchStatus = 200;
    enableDynamicSync();

    vi.spyOn(Hooks, "on").mockImplementation((hook: string, fn: any) => {
      const list = registeredHooks.get(hook) ?? [];
      list.push(fn);
      registeredHooks.set(hook, list);
      return list.length;
    });

    originalFetch = globalThis.fetch;
    globalThis.fetch = vi.fn(async (url: any, init?: any) => {
      const body = init?.body ? JSON.parse(String(init.body)) : {};
      posts.push({ url: String(url), body });
      return {
        ok: fetchOk,
        status: fetchStatus,
        statusText: fetchOk ? "OK" : "Internal Server Error",
        json: async () => fetchResponse,
      } as unknown as Response;
    }) as typeof globalThis.fetch;

    vi.spyOn(ui.notifications, "error").mockImplementation(() => undefined as any);
  });

  afterEach(() => {
    (game as any).user = originalUser;
    globalThis.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  async function fireHook(name: string, ...args: any[]) {
    const fns = registeredHooks.get(name) ?? [];
    for (const fn of fns) {
      const result = await fn(...args);
      if (Array.isArray(result)) await Promise.all(result);
    }
  }

  function postByPath(suffix: string): ICapturedPost | undefined {
    return posts.find((p) => new URL(p.url).pathname === `/dynamic/update/${suffix}`);
  }

  it("registers no hooks when activeUpdate() is false", () => {
    enableDynamicSync({ "dynamic-sync": false });
    activateUpdateHooks();
    expect(registeredHooks.size).toBe(0);
  });

  it("syncs hitpoints including drops to 0, temp-HP-only changes, and tempmax bonus updates", async () => {
    activateUpdateHooks();
    const actor = makeSyncActor({
      system: { attributes: { hp: { value: 0, max: 40, temp: 0, tempmax: 10 } } },
    });

    await fireHook("updateActor", actor, {
      system: { attributes: { hp: { value: 0, tempmax: 10 } } },
    });

    expect(posts).toHaveLength(2);
    expect(postByPath("hitpoints")?.body).toMatchObject({
      characterId: "987654",
      removedHitPoints: 50, // (40 + 10) - 0
      temporaryHitPoints: 0,
      dynamicSync: true,
    });
    expect(postByPath("hpbonus")?.body).toMatchObject({
      characterId: "987654",
      bonusHitPoints: 10,
    });

    posts.length = 0;
    const tempOnlyActor = makeSyncActor({
      system: { attributes: { hp: { value: 40, max: 40, temp: 12, tempmax: 0 } } },
    });
    await fireHook("updateActor", tempOnlyActor, {
      system: { attributes: { hp: { temp: 12 } } },
    });
    expect(posts).toHaveLength(1);
    expect(postByPath("hitpoints")?.body).toMatchObject({
      removedHitPoints: 0,
      temporaryHitPoints: 12,
    });
  });

  it("syncs currency, spell slots, pact slots, inspiration=false, death saves, and details.xp", async () => {
    activateUpdateHooks();
    const actor = makeSyncActor();

    await fireHook("updateActor", actor, {
      system: {
        currency: { gp: 25 },
        spells: { pact: { value: 0 }, spell1: { value: 2 } },
        attributes: {
          inspiration: false,
          death: { success: 1, failure: 2 },
        },
        details: { xp: { value: 6500 } },
      },
    });

    expect(postByPath("currency")?.body).toMatchObject({ pp: 1, gp: 25, ep: 0, sp: 10, cp: 4 });
    // Pact slots send remaining value (0), distinguishing it from used (max - value = 2)
    expect(postByPath("spell/slots")?.body).toMatchObject({ pact: true, spellslots: { level3: 0 } });
    // Standard spell slots send used count (max - value)
    expect(postByPath("spells/slots")?.body.spellslots).toEqual({ level1: 2, level2: 2 });
    expect(postByPath("inspiration")?.body.inspiration).toBe(false);
    expect(postByPath("deathsaves")?.body).toMatchObject({ failCount: 2, successCount: 1 });
    expect(postByPath("xp")?.body.currentXp).toBe(6500);
  });

  it("respects sync policy flags while allowing enabled policies, and ignores non-dynamic-sync actors", async () => {
    enableDynamicSync({ "dynamic-sync-policy-hitpoints": false, "dynamic-sync-policy-currency": false });
    activateUpdateHooks();

    const actor = makeSyncActor({ system: { attributes: { inspiration: true } } });
    await fireHook("updateActor", actor, {
      system: { attributes: { hp: { value: 10 }, inspiration: true }, currency: { gp: 5 } },
    });
    // Inspiration is still enabled (positive control), while HP and currency are blocked
    expect(posts).toHaveLength(1);
    expect(postByPath("inspiration")?.body.inspiration).toBe(true);

    posts.length = 0;
    enableDynamicSync();
    const nonSyncActor = makeSyncActor({ flags: { ddbimporter: { activeUpdate: false } } });
    await fireHook("updateActor", nonSyncActor, {
      system: { attributes: { hp: { value: 10 } } },
    });
    expect(posts).toHaveLength(0);
  });

  it("syncs exhaustion effects and condition CREATE/UPDATE/DELETE without mutating DICTIONARY.conditions", async () => {
    activateUpdateHooks();
    const actor = makeSyncActor();
    const proneDictEntry = DICTIONARY.conditions.find((c) => c.label === "Prone")!;
    const originalApplied = proneDictEntry.applied;

    await fireHook("createActiveEffect", {
      parent: actor,
      name: "Exhaustion (2)",
      statuses: new Set(["exhaustion"]),
      disabled: false,
      flags: {},
    });
    expect(postByPath("condition")?.body).toMatchObject({
      conditionId: 4,
      addCondition: true,
      level: 2,
    });

    posts.length = 0;
    await fireHook("createActiveEffect", {
      parent: actor,
      name: "Prone",
      statuses: new Set(["prone"]),
      disabled: false,
      flags: {},
    });
    expect(postByPath("condition")?.body).toMatchObject({
      conditionId: 12,
      addCondition: true,
    });

    posts.length = 0;
    await fireHook("updateActiveEffect", {
      parent: actor,
      name: "Prone",
      statuses: new Set(["prone"]),
      disabled: true,
      flags: {},
    });
    expect(postByPath("condition")?.body).toMatchObject({
      conditionId: 12,
      addCondition: false,
    });

    // Shared dictionary object must remain untouched
    expect(proneDictEntry.applied).toBe(originalApplied);
  });

  it("suppresses invalid-parameter error only for condition removal, not addition", async () => {
    fetchResponse = {
      success: false,
      message: "Bad Request",
      data: { data: { serverMessage: "The parameter(s) sent are invalid." } },
    };
    activateUpdateHooks();
    const actor = makeSyncActor();
    const effect = {
      parent: actor,
      name: "Prone",
      statuses: new Set(["prone"]),
      disabled: false,
      flags: {},
    };

    await fireHook("deleteActiveEffect", effect);
    expect(postByPath("condition")?.body).toMatchObject({ conditionId: 12, addCondition: false, totalHP: 45 });
    expect(ui.notifications.error).not.toHaveBeenCalled();

    posts.length = 0;
    await fireHook("createActiveEffect", effect);
    expect(postByPath("condition")?.body).toMatchObject({ conditionId: 12, addCondition: true });
    expect(ui.notifications.error).toHaveBeenCalledTimes(1);
  });

  it("notifies the user on proxy failure and rejects on HTTP error without showing a success-failure toast", async () => {
    fetchResponse = { success: false, message: "Upstream 500" };
    activateUpdateHooks();
    const actor = makeSyncActor();

    await fireHook("updateActor", actor, {
      system: { attributes: { hp: { value: 12 } } },
    });
    expect(posts).toHaveLength(1);
    expect(ui.notifications.error).toHaveBeenCalledWith(expect.stringContaining("Upstream 500"));

    vi.mocked(ui.notifications.error).mockClear();
    fetchOk = false;
    fetchStatus = 502;
    await expect(fireHook("updateActor", actor, {
      system: { attributes: { hp: { value: 8 } } },
    })).rejects.toThrow();
    expect(ui.notifications.error).not.toHaveBeenCalled();
  });
});
