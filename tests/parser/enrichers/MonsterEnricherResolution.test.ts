// @vitest-environment jsdom
// The enricher barrel loads first: importing DDBMonsterFeatureEnricher directly re-enters the
// enricher tree mid-evaluation and DDBGenericEnricher extends an undefined mixin.
import { DDBMonsterFeatureEnricher, MonsterEnrichers } from "../../../src/parser/enrichers/_module";
import { makeEnricherData } from "../../_fixtures/ddb/factories";
import { installActivityConfigStubs } from "../../_fixtures/ddb/stubs";

beforeAll(() => installActivityConfigStubs());

describe("monster enricher resolution", () => {
  function monsterHint(monsterName: string, name: string): string | null {
    const enricher = new DDBMonsterFeatureEnricher({
      activityGenerator: null as unknown as TActivityGenerator,
    });
    enricher.monsterName = monsterName;
    enricher.name = name;
    enricher.is2014 = false;
    enricher.monsterHintName = null;
    enricher._getMonsterNameHint();
    return enricher.monsterHintName;
  }

  it("prefers a monster's own enricher over a generic feature name", () => {
    expect(MonsterEnrichers.Zikzokrishka?.LairActions).toBeDefined();
    expect(monsterHint("Zikzokrishka", "Lair Actions")).toBe("Zikzokrishka");
  });

  it("keeps the generic enricher for a monster without its own", () => {
    expect(monsterHint("Test Wyrm", "Lair Actions")).toBe("Generic");
  });
});

describe("Zikzokrishka lair actions", () => {
  const LairActions = MonsterEnrichers.Zikzokrishka.LairActions;

  it("builds the lightning line as its own save", () => {
    const html = "<ul><li>Stones fall on one creature the test wyrm can see. The creature must succeed on a DC 15 Dexterity saving throw or take 7 (2d6) bludgeoning damage.</li>"
      + "<li>The test wyrm picks two points it can see and creates a 5-foot-wide line of lightning between them. The points must be within 40 feet of the wyrm and 40 feet of each other. Each creature in the line must succeed on a DC 15 Dexterity saving throw or take 7 (2d6) lightning damage.</li></ul>";
    const e = makeEnricherData(LairActions, {
      name: "Lair Actions",
      actions: null,
      ddbParser: { html, strippedHtml: html.replace(/<[^>]+>/g, " "), actionData: { damageParts: [] } },
    });
    const line = e.additionalActivities.find((a: IDDBAdditionalActivity) => a.init?.name === "Lightning Line");
    expect(line?.build).toMatchObject({
      saveOverride: { ability: ["dex"], dc: { formula: "15" } },
      onSave: "none",
      targetOverride: { template: { type: "line", size: "40", width: "5" } },
      rangeOverride: { value: "40" },
    });
    expect(line?.build?.damageParts?.[0]).toMatchObject({ number: 2, denomination: 6, types: ["lightning"] });
  });
});

describe("Hobgoblin War Mage Unhallowed Ground", () => {
  const UnhallowedGround = MonsterEnrichers.HobgoblinWarMage.UnhallowedGround;

  function build(text: string): InstanceType<typeof UnhallowedGround> {
    return makeEnricherData(UnhallowedGround, {
      name: "Unhallowed Ground (3rd-Level Spell; Concentration)",
      actions: null,
      ddbParser: { strippedHtml: text, actionData: { damageParts: [] } },
    });
  }

  it("places a square giving enemies inside it the vulnerability", () => {
    const e = build("The test adept picks a point within 30 feet of them. A 15-foot square of cold mist covers the ground there for up to 1 minute. Each enemy in that area is vulnerable to cold damage.");
    expect(e.type).toBe("utility");
    expect(e.activity?.data?.target).toMatchObject({ affects: { type: "enemy" }, template: { type: "square", size: "15" } });
    expect(e.activity?.data?.range).toMatchObject({ value: "30" });
    expect(e.activity?.data?.duration).toMatchObject({ value: "1", units: "minute", concentration: true });
    expect(e.activity?.data?.behaviors?.[0]).toMatchObject({ type: "applyActiveEffect", config: { effects: ["Unhallowed Ground"] } });
    const [effect] = e.effects;
    expect(effect).toMatchObject({ name: "Unhallowed Ground", standalone: true });
    expect(effect.changes?.[0]).toMatchObject({ key: "system.traits.dv.value", value: "cold" });
  });

  it("leaves other wording to the parser", () => {
    const e = build("The test adept glows faintly.");
    expect(e.type).toBeNull();
    expect(e.activity).toBeNull();
    expect(e.effects).toEqual([]);
  });
});
