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
