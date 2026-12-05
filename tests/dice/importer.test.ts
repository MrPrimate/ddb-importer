// How ddb-importer starts the dice library (src/hooks/init/ddbDice.ts). startDice keeps the api it
// got in module state, so each test loads the module (and what it imports) afresh.
const { startDdbDice } = vi.hoisted(() => ({ startDdbDice: vi.fn(() => ({ host: "ddb-importer" })) }));
vi.mock("../../vendor/dice-ddb-nice/index.mjs", async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  startDdbDice,
}));

const RUNNING = Symbol.for("dice-ddb-nice.running");
const PROTOTYPE = Symbol.for("dice-ddb-nice.prototype");
const globals = globalThis as Record<symbol, unknown>;

/** ddbDice and the modules the tests reach through it, from a fresh module registry. */
async function load() {
  vi.resetModules();
  const [dice, patreon, sources] = await Promise.all([
    import("../../src/hooks/init/ddbDice"),
    import("../../src/lib/PatreonHelper"),
    import("../../vendor/dice-ddb-nice/picker/sources.mjs"),
  ]);
  return { ...dice, PatreonHelper: patreon.default, StoreSource: sources.StoreSource };
}

describe("ddb-importer's dice start", () => {
  beforeEach(() => {
    startDdbDice.mockClear();
    delete globals[RUNNING];
    delete globals[PROTOTYPE];
  });
  afterAll(() => {
    delete globals[RUNNING];
    delete globals[PROTOTYPE];
  });

  it("leaves the dice to the dev prototype when it is active, and uses its copy", async () => {
    const { startDice, diceApi } = await load();
    globals[PROTOTYPE] = true;
    startDice();
    expect(startDdbDice).not.toHaveBeenCalled();
    expect(diceApi()).toBeNull();
    const prototypeApi = { host: "dice-ddb-nice" };
    globals[RUNNING] = { host: "dice-ddb-nice", api: prototypeApi };
    expect(diceApi()).toBe(prototypeApi);
  });

  it("starts nothing when the dice integration is turned off for the world", async () => {
    const { startDice, diceApi } = await load();
    // utils.getSetting reads through the global game.settings, which outlives the module reset
    const get = vi.spyOn(game.settings, "get").mockReturnValue(false);
    try {
      startDice();
      expect(startDdbDice).not.toHaveBeenCalled();
      expect(diceApi()).toBeNull();
    } finally {
      get.mockRestore();
    }
  });

  it("starts the library under ddb-importer with prefixed settings and no settings menus", async () => {
    const { startDice, diceApi } = await load();
    startDice();
    expect(startDdbDice).toHaveBeenCalledTimes(1);
    expect(startDdbDice.mock.calls[0]).toEqual([expect.objectContaining({
      moduleId: "ddb-importer",
      settingsPrefix: "dice-",
      assetRoot: "modules/ddb-importer/vendor/dice-ddb-nice",
      menus: false,
      styles: true,
      logger: expect.objectContaining({ debug: expect.any(Function) }),
    })]);
    expect(diceApi()).toEqual({ host: "ddb-importer" });
  });

  it("lets only GOD tier download dice during the trial", async () => {
    const { canDownloadDice, PatreonHelper } = await load();
    const tier = vi.spyOn(PatreonHelper, "getPatreonTier");
    try {
      tier.mockReturnValue("GOD");
      expect(canDownloadDice()).toBe(true);
      for (const other of ["UNDYING", "COFFEE", ""]) {
        tier.mockReturnValue(other);
        expect(canDownloadDice(), other).toBe(false);
      }
    } finally {
      tier.mockRestore();
    }
  });

  it("gives the picker the store when the tier cannot download", async () => {
    const { diceSource, StoreSource } = await load();
    expect(diceSource(false)).toBeInstanceOf(StoreSource);
    // ddb-importer is not active in the mocks, so there is no proxy source either
    expect(diceSource(true)).toBeInstanceOf(StoreSource);
  });
});
