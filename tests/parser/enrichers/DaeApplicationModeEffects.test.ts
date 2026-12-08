// @vitest-environment jsdom
/**
 * Applied effects whose changes read the recipient's own data carry DAE's per-effect "dnd5e"
 * application mode, which keeps `@` for the target instead of DAE's legacy mode filling it from the user.
 */
import { DDBItemEnricher, ItemEnrichers } from "../../../src/parser/enrichers/_module";
import * as SpellEnrichers from "../../../src/parser/enrichers/spell/_module";
import DDBEnricherData from "../../../src/parser/enrichers/data/DDBEnricherData";
import DDBItemActivity from "../../../src/parser/activities/DDBItemActivity";
import { makeEnricherData } from "../../_fixtures/ddb/factories";
import { installActivityConfigStubs } from "../../_fixtures/ddb/stubs";

type TConstructor = new (options: ConstructorParameters<typeof DDBEnricherData>[0]) => DDBEnricherData;

/** Run the real hint consumer for one item enricher and return the effects it builds. */
async function createEffects(Enricher: TConstructor, name: string): Promise<I5eEffectData[]> {
  const doc = {
    _id: "daeModeItem12345", name, type: "consumable", img: "icons/svg/item-bag.svg",
    system: { description: { value: "Application mode fixture." }, activities: {}, type: { value: "potion" } },
    flags: { ddbimporter: {} },
    effects: [],
  } as unknown as I5eItemData;
  const hints = makeEnricherData(Enricher, { name, data: doc, ddbParser: { originalName: name } });
  const factory = new DDBItemEnricher({ activityGenerator: DDBItemActivity });
  Object.assign(factory, {
    ddbParser: hints.ddbParser, document: doc, loadedEnricher: hints, name, is2014: false, is2024: true,
  });
  return factory.createEffects();
}

beforeEach(() => {
  installActivityConfigStubs();
});

describe("DAE application mode on applied effects", () => {
  it("Haint Hooch's flight copies the drinker's walking speed", async () => {
    const effects = await createEffects(ItemEnrichers.HaintHooch as unknown as TConstructor, "Haint Hooch");
    const flight = effects.find((effect) => effect.name === "Heightened Potency: Flight")!;
    expect(flight.transfer).toBe(false);
    expect(flight.system!.changes![0]).toMatchObject({ key: "system.attributes.movement.speeds.fly", value: "@attributes.movement.speeds.walk" });
    expect(flight.flags?.dae?.applicationMode).toBe("dnd5e");
  });

  it("the Gold Oozebean copies the eater's walking speed", async () => {
    const effects = await createEffects(ItemEnrichers.FrefilsJollyOozebeanSugarbombs as unknown as TConstructor, "Frefil's Jolly Oozebean Sugarbombs");
    const gold = effects.find((effect) => effect.name === "Oozebean: Gold")!;
    expect(gold.transfer).toBe(false);
    expect(gold.system!.changes![0]).toMatchObject({ key: "system.attributes.movement.speeds.climb", value: "@attributes.movement.speeds.walk" });
    expect(gold.flags?.dae?.applicationMode).toBe("dnd5e");
  });

  it.each([
    ["Spider Climb", SpellEnrichers.SpiderClimb, undefined],
    ["Syluns Viper", SpellEnrichers.SylunsViper, "Spectral Snake"],
    ["Faerie Toast", SpellEnrichers.FaerieToast, "Faerie Toast: Gossamer Wings"],
    ["Flipperform", SpellEnrichers.Flipperform, "Flipperform"],
    ["Curse of Ravenous Hunger", SpellEnrichers.CurseOfRavenousHunger, "Curse of Ravenous Hunger: Stage 2"],
  ])("%s reads the target's own data", (name, Enricher, effectName) => {
    const hints = makeEnricherData(Enricher as unknown as TConstructor, { name, data: { name } }).effects;
    const hint = hints.find((effect) => effect.name === effectName)!;
    expect(hint.changes?.some((change) => String(change.value).includes("@"))).toBe(true);
    expect(hint.data?.flags?.dae?.applicationMode).toBe("dnd5e");
  });
});
