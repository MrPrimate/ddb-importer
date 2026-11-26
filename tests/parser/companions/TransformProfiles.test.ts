const lib = vi.hoisted(() => ({ compendium: null as any }));
const factory = vi.hoisted(() => ({ process: vi.fn() }));
const log = vi.hoisted(() => ({ warn: vi.fn() }));

vi.mock("../../../src/lib/_module", () => ({
  CompendiumHelper: { getCompendiumType: () => lib.compendium },
}));
vi.mock("../../../src/lib/Logger", () => ({ default: { warn: log.warn, debug: vi.fn() } }));
vi.mock("../../../src/lib/Utils", () => ({
  default: { normalizeString: (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "") },
}));
vi.mock("../../../src/parser/DDBMonsterFactory", () => ({
  default: class {
    processIntoCompendium(...args: any[]) {
      return factory.process(...args);
    }
  },
}));

import { resolveTransformProfileUuids } from "../../../src/parser/companions/types/TransformProfiles";

/** A monster pack whose index starts empty and gains the given entries once the factory runs. */
function makePack(afterMunch: any[]) {
  const pack: any = { index: [] as any[] };
  pack.getIndex = async () => pack.index;
  factory.process.mockImplementation(async () => {
    pack.index = afterMunch;
  });
  return pack;
}

describe("resolveTransformProfileUuids", () => {
  beforeEach(() => {
    factory.process.mockReset();
    log.warn.mockReset();
    (globalThis as any).game.user.isGM = true;
  });

  it("munches a missing monster by its DDB id and links it", async () => {
    lib.compendium = makePack([{ name: "Test Beast", uuid: "Compendium.test.Actor.beast", flags: { ddbimporter: { id: 1234 } } }]);
    const profiles: any[] = [{ name: "Test Beast#1234" }];
    await resolveTransformProfileUuids({ profiles, is2014: false });
    expect(factory.process).toHaveBeenCalledWith([1234]);
    expect(profiles[0]).toMatchObject({ name: "Test Beast", uuid: "Compendium.test.Actor.beast" });
  });

  it("leaves the profile unlinked when the munch fails, without throwing", async () => {
    lib.compendium = makePack([]);
    factory.process.mockRejectedValue(new Error("No session"));
    const profiles: any[] = [{ name: "Test Beast#1234" }];
    await expect(resolveTransformProfileUuids({ profiles, is2014: true })).resolves.toBe(profiles);
    expect(profiles[0].uuid).toBeUndefined();
    expect(log.warn).toHaveBeenCalledWith(expect.stringContaining("No session"));
  });

  it("tries every name search even when an earlier one fails", async () => {
    const pack: any = { index: [] as any[] };
    pack.getIndex = async () => pack.index;
    lib.compendium = pack;
    factory.process.mockImplementation(async (_ids: any, name: string) => {
      if (name === "First Beast") throw new Error("No session");
      pack.index = [{ name: "Second Beast", uuid: "Compendium.test.Actor.second", system: { source: { rules: "2024" } } }];
    });
    const profiles: any[] = [{ name: "First Beast" }, { name: "Second Beast" }];
    await resolveTransformProfileUuids({ profiles, is2014: false });
    expect(factory.process).toHaveBeenCalledTimes(2);
    expect(profiles[0].uuid).toBeUndefined();
    expect(profiles[1].uuid).toBe("Compendium.test.Actor.second");
  });
});
