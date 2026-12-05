// The dice library's enabledSets setting (vendor/dice-ddb-nice/settings.mjs): overlapping picker
// updates each see the list the previous one left.
import { updateEnabledSets, getEnabledSets } from "../../vendor/dice-ddb-nice/settings.mjs";

vi.mock("../../vendor/dice-ddb-nice/picker/picker.mjs", () => ({ DdbDicePicker: class {} }));
vi.mock("../../vendor/dice-ddb-nice/dsn-features.mjs", () => ({ DiceSettingsConfig: class {} }));
vi.mock("../../vendor/dice-ddb-nice/dsn-wrappers.mjs", () => ({ registerFeatureSetting: vi.fn(), syncWrappers: vi.fn() }));

describe("dice enabledSets updates", () => {
  let stored: unknown;

  beforeEach(() => {
    stored = ["00101"];
    vi.stubGlobal("game", {
      settings: {
        get: () => stored,
        // A server round trip: the new value lands a tick later.
        set: async (_module: string, _key: string, value: unknown) => {
          await new Promise((resolve) => setTimeout(resolve, 0));
          stored = value;
          return value;
        },
      },
    });
  });
  afterEach(() => vi.unstubAllGlobals());

  it("keeps every change when updates overlap", async () => {
    await Promise.all([
      updateEnabledSets((enabled: string[] | null) => [...(enabled ?? []), "00102"]),
      updateEnabledSets((enabled: string[] | null) => [...(enabled ?? []), "00103"]),
      updateEnabledSets((enabled: string[] | null) => (enabled ?? []).filter((id) => id !== "00101")),
    ]);
    expect(getEnabledSets()).toEqual(["00102", "00103"]);
  });

  it("leaves the setting alone when the change returns null", async () => {
    stored = null;
    await updateEnabledSets(() => null);
    expect(getEnabledSets()).toBeNull();
  });
});
