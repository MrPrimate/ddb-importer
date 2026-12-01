// @vitest-environment jsdom
import "../../../src/parser/features/CharacterFeatureFactory";
import DDBRace from "../../../src/parser/race/DDBRace";

// 2014 race "Ability Score Increase" text is parsed into an ASI advancement configuration, as
// munched races carry no structured ability data.
describe("DDBRace.parseAbilityScoreText", () => {
  const parse = (text: string) => DDBRace.parseAbilityScoreText(text);

  it("reads fixed increases", () => {
    expect(parse("Your Strength score increases by 2, and your Charisma score increases by 1.")).toEqual({
      fixed: { str: 2, cha: 1 }, points: 0, cap: 2, locked: [],
    });
    expect(parse("Your <strong>Constitution</strong> score increases by 2.").fixed).toEqual({ con: 2 });
    expect(parse("Your Wisdom score increases by 2, and your Dexterity increases by 1.").fixed).toEqual({ wis: 2, dex: 1 });
  });

  it("gives every score +1 for the human wording", () => {
    expect(parse("Your ability scores each increase by 1.")).toEqual({
      fixed: { str: 1, dex: 1, con: 1, int: 1, wis: 1, cha: 1 }, points: 0, cap: 2, locked: [],
    });
  });

  it("reads free points beside a fixed increase and locks the fixed score", () => {
    expect(parse("Your Charisma score increases by 2, and two other ability scores of your choice increase by 1.")).toEqual({
      fixed: { cha: 2 }, points: 2, cap: 1, locked: ["cha"],
    });
    expect(parse("Your Wisdom score increases by 2, and one other ability score of your choice increases by 1.")).toEqual({
      fixed: { wis: 2 }, points: 1, cap: 1, locked: ["wis"],
    });
  });

  it("reads free points with no fixed increase", () => {
    expect(parse("Two different ability scores of your choice increase by 1.")).toEqual({
      fixed: {}, points: 2, cap: 1, locked: [],
    });
    expect(parse("One ability score of your choice increases by 2.")).toEqual({
      fixed: {}, points: 2, cap: 2, locked: [],
    });
  });

  it("reads the flexible +2/+1 or three +1 rule", () => {
    const expected = { fixed: {}, points: 3, cap: 2, locked: [] };
    expect(parse("When determining your character’s ability scores, increase one score by 2 and a different one by 1, or increase three scores by 1.")).toEqual(expected);
    expect(parse("When determining your ability scores, increase one of those scores by 2 and increase a different score by 1, or increase three different scores by 1.")).toEqual(expected);
  });

  it("reads lists of scores", () => {
    expect(parse("Your Strength, Dexterity, and Wisdom scores each increase by 1.").fixed).toEqual({ str: 1, dex: 1, wis: 1 });
    expect(parse("Your Intelligence and Charisma scores both increase by 1.").fixed).toEqual({ int: 1, cha: 1 });
  });

  it("reads a choice between named scores as a locked free point", () => {
    expect(parse("Your Strength score increases by 2, and either your Dexterity score or Wisdom score increases by 1 (your choice).")).toEqual({
      fixed: { str: 2 }, points: 1, cap: 1, locked: ["str", "con", "int", "cha"],
    });
    expect(parse("Either your Dexterity or Intelligence score increases by 1.")).toEqual({
      fixed: {}, points: 1, cap: 1, locked: ["str", "con", "wis", "cha"],
    });
    expect(parse("Your Constitution score increases by 2, and you can choose to increase either your Strength or Wisdom score by 1.")).toEqual({
      fixed: { con: 2 }, points: 1, cap: 1, locked: ["dex", "con", "int", "cha"],
    });
  });

  it("reads reductions as negative fixed values", () => {
    expect(parse("Your Dexterity score increases by 2, but your Strength score decreases by 2.").fixed).toEqual({ dex: 2, str: -2 });
    expect(parse("Your Dexterity score increases by 2, and your Strength score is reduced by 2.").fixed).toEqual({ dex: 2, str: -2 });
  });
});

describe("DDBRace.parseAbilityScoreText markup", () => {
  it("joins words split by inline tags", () => {
    expect(DDBRace.parseAbilityScoreText("<p>Your Strength score increases by 2, and your Dexterity score incre<span class=\"No-Break\">ases by 1.</span></p>").fixed)
      .toEqual({ str: 2, dex: 1 });
  });
});
