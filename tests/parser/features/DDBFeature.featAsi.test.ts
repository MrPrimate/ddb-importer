// @vitest-environment jsdom
/**
 * The feat's "+1 to an ability" sentence becomes an AbilityScoreImprovement advancement. Many
 * third-party and 2014 printings leave out the word "score", which the readers must still accept
 * without mistaking other increases ("your reach by 1") for an ASI.
 */
// CharacterFeatureFactory must load first, it initialises the feature class chain
import "../../../src/parser/features/CharacterFeatureFactory";
import DDBFeature from "../../../src/parser/features/DDBFeature";

function featAsi(description: string, modifiers: any[] = []) {
  const feature = Object.assign(Object.create(DDBFeature.prototype) as DDBFeature, {
    ddbDefinition: { id: 77, entityTypeId: 1088085227, name: "Test Feat", description },
    ddbData: { character: { modifiers: { feat: modifiers } } },
    isMuncher: false,
    data: { system: {} },
  });
  feature.generateFeatAbilityScoreAdvancement();
  return Object.values(feature.data.system.advancement ?? {}) as any[];
}

describe("DDBFeature.generateFeatAbilityScoreAdvancement", () => {
  it("locks the other abilities when the sentence names several without \"score\"", () => {
    const bonus = { type: "bonus", subType: "wisdom-score", value: 1, restriction: "", componentId: 77, componentTypeId: 1088085227 };
    const [advancement] = featAsi("<p>Increase your Intelligence, Wisdom, or Charisma by 1, to a maximum of 20.</p>", [bonus]);
    expect(advancement.type).toBe("AbilityScoreImprovement");
    expect(advancement.configuration.points).toBe(1);
    expect([...advancement.configuration.locked].sort()).toEqual(["con", "dex", "str"]);
    expect(advancement.value.assignments).toEqual({ wis: 1 });
  });

  it("fixes a single named ability without \"score\"", () => {
    const [advancement] = featAsi("<p>Increase your Dexterity by 1, to a maximum of 20.</p>");
    expect(advancement.configuration.fixed).toEqual({ dex: 1 });
  });

  it("keeps reading the \"score\" wording", () => {
    const [advancement] = featAsi("<p>Increase your Strength or Dexterity score by 1, to a maximum of 20.</p>");
    expect([...advancement.configuration.locked].sort()).toEqual(["cha", "con", "int", "wis"]);
  });

  it("finds the ability sentence after an unrelated increase", () => {
    const [advancement] = featAsi("<p>You can increase your reach by 5 feet. Increase your Strength or Dexterity by 1, to a maximum of 20.</p>");
    expect([...advancement.configuration.locked].sort()).toEqual(["cha", "con", "int", "wis"]);
    const [fixed] = featAsi("<p>Increase your speed by 5 feet. Increase your Wisdom by 1, to a maximum of 20.</p>");
    expect(fixed.configuration.fixed).toEqual({ wis: 1 });
    // the hint is the ASI sentence alone
    expect(fixed.hint).toBe("Increase your Wisdom by 1, to a maximum of 20.");
  });

  it("reads abilities named without \"your\" (The Warlord Class's Helping Hand)", () => {
    const [advancement] = featAsi("<p>Increase Wisdom, Intelligence, or Charisma by 1, to a maximum of 20.</p>");
    expect(advancement.configuration.points).toBe(1);
    expect([...advancement.configuration.locked].sort()).toEqual(["con", "dex", "str"]);
    const [fixed] = featAsi("<p>Increase Charisma by 1, to a maximum of 20.</p>");
    expect(fixed.configuration.fixed).toEqual({ cha: 1 });
    expect(featAsi("<p>Increase the range by 1 foot.</p>")).toEqual([]);
    expect(advancement.hint).toBe("Increase Wisdom, Intelligence, or Charisma by 1, to a maximum of 20.");
    // conditional prose without "your" is not a permanent ASI
    expect(featAsi("<p>While transformed, increase Strength by 2.</p>")).toEqual([]);
    expect(featAsi("<p>While transformed, increase Strength by 2, to a maximum of 20.</p>")).toEqual([]);
    expect(featAsi("<p>While transformed, increase Strength or Dexterity by 1, to a maximum of 20.</p>")).toEqual([]);
    // a two-point choice between abilities is not the one-point locked form
    expect(featAsi("<p>Increase Strength or Dexterity by 2, to a maximum of 20.</p>")).toEqual([]);
    expect(featAsi("<p>Increase Strength, speed, or reach by 1, to a maximum of 20.</p>")).toEqual([]);
  });

  it("ignores an increase that names no ability", () => {
    expect(featAsi("<p>When you hit, you can increase your reach for that attack by 1 foot.</p>")).toEqual([]);
    expect(featAsi("<p>Increase your speed by 5 feet.</p>")).toEqual([]);
  });
});
