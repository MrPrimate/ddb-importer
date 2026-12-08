// @vitest-environment jsdom
// _multiSaveActivityGeneration gives a document that describes several saving throws one
// activity per property. Only the first save reaches the single-save parsers, so before this
// everything else an item did existed only as prose - see docs/multi-roll-items.md.

// CharacterFeatureFactory must load first, it initialises the activity/feature class chain
import "../../../src/parser/features/CharacterFeatureFactory";
import DDBActivityFactoryMixin from "../../../src/parser/activities/mixins/DDBActivityFactoryMixin";

interface IGeneratorStub {
  name: string;
  additionalActivities: any[];
  enricher: { addAutoAdditionalActivities: boolean; additionalActivities: any[]; keepParsedActivities?: boolean };
  _saveBearingSections: (text: string) => any[];
}

function generate(text: string, {
  primarySave = null,
  skipFirstSection = true,
  enricherActivities = [] as any[],
  addAutoAdditionalActivities = true,
  keepParsedActivities = false,
  ...rest
}: Record<string, any> = {}): any[] {
  const stub: IGeneratorStub = {
    name: "Test Item",
    additionalActivities: [],
    enricher: { addAutoAdditionalActivities, additionalActivities: enricherActivities, keepParsedActivities },
    _saveBearingSections: (DDBActivityFactoryMixin.prototype as any)._saveBearingSections,
  };
  (DDBActivityFactoryMixin.prototype as any)._multiSaveActivityGeneration.call(stub, {
    text, primarySave, skipFirstSection, ...rest,
  });
  return stub.additionalActivities;
}

const ARCANE_CANNON = [
  "<p>This Large cannon is imbued with magic.</p>",
  "<p><strong>Acid Jet.</strong> Each creature in that line must make a DC 15 Dexterity saving throw,",
  " taking 22 (4d10) acid damage on a failed save, or half as much damage on a successful one.</p>",
  "<p><strong>Frost Shot.</strong> Each creature must make a DC 15 Constitution saving throw.",
  " On a failed save, a creature takes 22 (4d10) cold damage.</p>",
  "<p><strong>Poison Spray.</strong> The cannon expels poison gas in a 60-foot cone.",
  " Each creature must make a DC 15 Constitution saving throw.</p>",
].join("");

describe("_multiSaveActivityGeneration - sectioned text", () => {
  it("names an activity after each section beyond the first", () => {
    const outlines = generate(ARCANE_CANNON);

    expect(outlines.map((outline) => outline.name)).toEqual(["Frost Shot", "Poison Spray"]);
    expect(outlines.every((outline) => outline.type === "save")).toBe(true);
    expect(outlines[0].options.saveOverride).toEqual({ ability: ["con"], dc: { calculation: "", formula: "15" } });
  });

  it("spends nothing on the later sections unless asked", () => {
    expect(generate(ARCANE_CANNON).map((outline) => outline.options.generateConsumption)).toEqual([false, false]);
  });

  it("spends the primary's use on each later mode when asked and the text offers them as alternatives", () => {
    const modes = ARCANE_CANNON.replace("is imbued with magic.", "fires one of the following blasts.");
    expect(generate(modes, { sectionConsumption: true }).map((outline) => outline.options.generateConsumption))
      .toEqual([true, true]);
  });

  it("spends nothing on sections that are not offered as alternatives", () => {
    expect(generate(ARCANE_CANNON, { sectionConsumption: true }).map((outline) => outline.options.generateConsumption))
      .toEqual([false, false]);
  });

  it("spends nothing on what happens to a target afterwards", () => {
    const text = [
      "<p>Each creature within 30 feet must succeed on a DC 13 Wisdom saving throw or be charmed for 1 minute.",
      " When a creature is charmed this way, apply one of the effects below at random.</p>",
      "<p><strong>Reeling.</strong> The creature has disadvantage on attack rolls.</p>",
      "<p><strong>Wobbling.</strong> When the creature moves, it must succeed on a DC 13 Dexterity saving throw",
      " or fall prone.</p>",
    ].join("");
    const outlines = generate(text, { sectionConsumption: true });
    expect(outlines.length).toBeGreaterThan(0);
    expect(outlines.every((outline) => outline.options.generateConsumption === false)).toBe(true);
  });

  it.each([
    ["a menu whose first mode mentions later turns", "The test drake uses one of the following breath weapons. Ember Breath. Each creature in a 15-foot cone takes 2d6 fire damage on subsequent turns.", true],
    ["a random mode the monster rolls", "The test storm creates one of the following effects at random (roll 1d4).", true],
    ["a choice of effects on each creature", "Each creature in a 30-foot cone is subjected to one of the following effects of the test tank's choice.", true],
    ["a random effect on the target", "The target suffers one of the following effects at random.", false],
    ["no offer at all", "The test beast exhales a puff of gas at one creature within 5 feet of it.", false],
  ])("reads alternatives from the offering sentence only: %s", (_label, leadIn, expected) => {
    expect(DDBActivityFactoryMixin.sectionsAreAlternatives(leadIn)).toBe(expected);
  });

  it("spends nothing on modes the monster can pick again on later turns", () => {
    const text = [
      "<p>A cloud appears. When it appears, and as a bonus action on later turns, the caster can cause one of",
      " the following effects beneath it.</p>",
      "<p><strong>Hail.</strong> Each creature beneath must make a DC 15 Dexterity saving throw.</p>",
      "<p><strong>Sleet.</strong> Each creature beneath must make a DC 15 Constitution saving throw.</p>",
    ].join("");
    expect(DDBActivityFactoryMixin.sectionsAreAlternatives("When it appears, and as a bonus action on later turns, it can cause one of the following effects")).toBe(false);
    expect(generate(text, { sectionConsumption: true }).map((outline) => outline.options.generateConsumption))
      .toEqual([false]);
  });

  it("never spends on sections beside an attack, which can be what a hit adds", () => {
    const outlines = generate(ARCANE_CANNON, { sectionConsumption: true, skipFirstSection: false });
    expect(outlines.every((outline) => outline.options.generateConsumption === false)).toBe(true);
  });

  it("gives each activity the damage of its own section", () => {
    const [frostShot, poisonSpray] = generate(ARCANE_CANNON);

    expect(frostShot.options.damageParts).toHaveLength(1);
    expect(frostShot.options.damageParts[0].number).toBe(4);
    expect(frostShot.options.damageParts[0].types).toEqual(["cold"]);
    expect(frostShot.options.generateDamage).toBe(true);
    // Poison Spray names no damage of its own, so it must not inherit Frost Shot's
    expect(poisonSpray.options.damageParts).toEqual([]);
    expect(poisonSpray.options.generateDamage).toBe(false);
  });

  it("keeps every section when the primary describes something else, such as a weapon attack", () => {
    expect(generate(ARCANE_CANNON, { skipFirstSection: false }).map((outline) => outline.name))
      .toEqual(["Acid Jet", "Frost Shot", "Poison Spray"]);
  });

  it("reads a half-on-save rider from the section it belongs to", () => {
    const [acidJet, frostShot] = generate(ARCANE_CANNON, { skipFirstSection: false });

    expect(acidJet.options.onSave).toBe("half");
    expect(frostShot.options.onSave).toBe("none");
  });

  it("carries each section's own rules text onto its activity", () => {
    const [frostShot, poisonSpray] = generate(ARCANE_CANNON);

    // dnd5e falls back to the whole document description when an activity has none, so without
    // this every generated activity's card would repeat all the others
    expect(frostShot.options.data.description.value).toContain("Constitution saving throw");
    expect(frostShot.options.data.description.value).not.toContain("Acid Jet");
    expect(poisonSpray.options.data.description.value).toContain("60-foot cone");
  });

  it("leaves the description alone in flat mode, where no section owns the text", () => {
    const text = "<p>Anyone who can see you must succeed on a DC 19 Wisdom saving throw."
      + " Each creature in that area must make a DC 19 Constitution saving throw.</p>";
    const [conSave] = generate(text, { primarySave: { ability: ["wis"], dc: { calculation: "", formula: "19" } } });

    expect(conSave.name).toBe("Con Save");
    expect(conSave.options.data).toBeUndefined();
  });

  it("asks the caller for a per-section target and omits it when the section names no area", () => {
    const outlines = generate(ARCANE_CANNON, {
      targetOverrideForSection: (section: string) => section.includes("60-foot cone")
        ? { template: { type: "cone", size: "60" } }
        : null,
    });

    expect(outlines[0].options.targetOverride).toBeUndefined();
    expect(outlines[1].options.targetOverride).toEqual({ template: { type: "cone", size: "60" } });
  });

  it("ignores a save restated later in the same section", () => {
    const text = [
      "<p><strong>Vile Miasma.</strong> A DC 16 Constitution saving throw. It repeats the",
      " DC 16 Constitution saving throw at the end of each of its turns.</p>",
      "<p><strong>Fanned Flames.</strong> A DC 16 Dexterity saving throw.</p>",
    ].join("");

    expect(generate(text).map((outline) => outline.name)).toEqual(["Fanned Flames"]);
  });

  it("falls back to the ability name when the label is a prerequisite clause", () => {
    const text = [
      "<p><strong>(Prerequisite: 8th level, Fey Ancestry trait or the fey creature type)</strong>",
      " a DC 16 Charisma saving throw.</p>",
      "<p><strong>(Prerequisite: Slay Malfuriel the Betrayer)</strong> a DC 16 Constitution saving throw.</p>",
    ].join("");

    expect(generate(text).map((outline) => outline.name)).toEqual(["Con Save"]);
  });

  it("splits a block headed by headings at the bold labels beneath them", () => {
    // one heading covers every option, so at the heading level the options share one section
    const text = [
      "<h4>Lair Actions</h4>",
      "<p>On initiative count 20 the warden takes one of the following lair actions:</p>",
      "<ul><li><strong>Falling Stones.</strong> Each creature in a 10-foot cube must make a DC 15 Dexterity saving throw,",
      " taking 7 (2d6) bludgeoning damage on a failed save.</li>",
      "<li><strong>Grasping Roots.</strong> One creature must succeed on a DC 15 Strength saving throw or be restrained.</li>",
      "<li><strong>Spark Shower.</strong> Each creature within 10 feet of a point must make a DC 15 Dexterity saving throw,",
      " taking 9 (2d8) fire damage on a failed save.</li></ul>",
      "<h4>Regional Effects</h4>",
      "<p>The air near the lair smells of moss.</p>",
    ].join("");

    const outlines = generate(text, { skipFirstSection: false });
    expect(outlines.map((outline) => outline.name)).toEqual(["Falling Stones", "Grasping Roots", "Spark Shower"]);
    // the third option shares the first's roll and DC, and still keeps its own damage
    expect(outlines[2].options.damageParts.map((part: any) => part.types)).toEqual([["fire"]]);
    expect(outlines[2].options.data.description.value).not.toContain("moss");
  });

  it("keeps the heading level when the bold labels beneath it split nothing further", () => {
    const text = [
      "<h4>Breath</h4><p>Each creature must make a DC 15 Dexterity saving throw. <strong>Note.</strong> It glows.</p>",
      "<h4>Gaze</h4><p>One creature must succeed on a DC 15 Wisdom saving throw.</p>",
    ].join("");

    expect(generate(text, { skipFirstSection: false }).map((outline) => outline.name)).toEqual(["Breath", "Gaze"]);
  });

  it("strips the quotes DDB wraps a spoken command word in", () => {
    const text = [
      "<p><em><strong>&ldquo;Cower.&rdquo;</strong></em> a DC 17 Wisdom saving throw.</p>",
      "<p><em><strong>&ldquo;Survive.&rdquo;</strong></em> a DC 15 Wisdom saving throw.</p>",
    ].join("");

    expect(generate(text, { skipFirstSection: false }).map((outline) => outline.name))
      .toEqual(["Cower", "Survive"]);
  });
});

describe("_multiSaveActivityGeneration - flat text", () => {
  const MANY_HANDS = "<p>Anyone who can see you must succeed on a DC 19 Wisdom saving throw or be frightened."
    + " Each creature in that area must make a DC 19 Constitution saving throw.</p>";

  it("names each remaining save after its ability", () => {
    const outlines = generate(MANY_HANDS, {
      primarySave: { ability: ["wis"], dc: { calculation: "", formula: "19" } },
    });

    expect(outlines.map((outline) => outline.name)).toEqual(["Con Save"]);
  });

  it("gives each remaining save the damage its own sentences name, not an earlier paragraph's", () => {
    const text = "<p>Each creature must succeed on a DC 14 Wisdom saving throw or be frightened. A creature near the"
      + " rubble must make a DC 14 Dexterity saving throw, taking 7 (2d6) bludgeoning damage on a failed save.</p>"
      + "<p><strong>Next.</strong> Stones fall for 9 (2d8) damage. A DC 14 Strength saving throw avoids being knocked prone.</p>";
    const outlines = generate(text, { primarySave: { ability: ["wis"], dc: { calculation: "", formula: "14" } } });
    const damage = (name: string) => outlines.find((outline) => outline.name === name)?.options.damageParts
      .map((part: any) => `${part.number}d${part.denomination}`);
    expect(damage("Dex Save")).toEqual(["2d6"]);
    expect(damage("Str Save")).toEqual([]);
  });

  it("halves a later save's damage when its own sentences say so", () => {
    const text = "<p>Each creature within 10 feet of the test engine must succeed on a DC 15 Dexterity saving throw or take"
      + " 7 (2d6) fire damage. At the end of its next turn, the engine lands, and each creature beneath it must make a DC 15"
      + " Strength saving throw. On a failed save, a creature takes 14 (4d6) bludgeoning damage. On a successful save, a"
      + " creature takes half as much damage.</p>";
    const outlines = generate(text, { primarySave: { ability: ["dex"], dc: { calculation: "", formula: "15" } } });
    expect(outlines.map((outline) => [outline.name, outline.options.onSave])).toEqual([["Str Save", "half"]]);
  });

  it("keeps another save's half damage off a save whose own text has none", () => {
    const text = "<p>Each creature within 10 feet of the test pane must make a DC 14 Dexterity saving throw, taking 7 (2d6)"
      + " slashing damage on a failed save, or half as much damage on a successful one. A creature near the vortex must"
      + " succeed on a DC 14 Strength saving throw or be pulled in, taking 5 (2d4) necrotic damage.</p>";
    const outlines = generate(text, { primarySave: { ability: ["dex"], dc: { calculation: "", formula: "14" } } });
    expect(outlines.map((outline) => [outline.name, outline.options.onSave])).toEqual([["Str Save", "none"]]);
  });

  it("joins the halves of an either/or save", () => {
    const text = "a DC 15 Dexterity saving throw. Later, a DC 15 Strength or Dexterity saving throw.";

    expect(generate(text, { primarySave: { ability: ["dex"], dc: { calculation: "", formula: "15" } } })
      .map((outline) => outline.name)).toEqual(["Str/Dex Save"]);
  });

  it("deduplicates a save restated at the same DC", () => {
    const text = "make a DC 15 Constitution saving throw. It repeats the DC 15 Constitution save each turn.";

    expect(generate(text, { primarySave: { ability: ["con"], dc: { calculation: "", formula: "15" } } }))
      .toEqual([]);
  });

  it("separates the same ability asked for at a different DC", () => {
    const text = "a DC 13 Wisdom saving throw. Later, a DC 18 Wisdom saving throw.";

    expect(generate(text, { primarySave: { ability: ["wis"], dc: { calculation: "", formula: "13" } } })
      .map((outline) => outline.name)).toEqual(["Wis Save"]);
  });

  it("builds a swallower's own roll to keep its meal down as a save it makes itself", () => {
    const text = "<p>The target must succeed on a DC 17 Strength saving throw or be swallowed by the test worm."
      + " If the worm takes 20 damage or more on a single turn, it must succeed on a DC 16 Constitution saving throw"
      + " at the end of that turn or regurgitate the creature.</p>";

    const outlines = generate(text, { primarySave: { ability: ["str"], dc: { calculation: "", formula: "17" } } });
    expect(outlines.map((outline) => outline.name)).toEqual(["Regurgitate Save"]);
    expect(outlines[0].options).toMatchObject({
      saveOverride: { ability: ["con"], dc: { formula: "16" } },
      targetOverride: { affects: { type: "self" } },
      activationOverride: { type: "turnEnd" },
      noeffect: true,
    });
    expect(outlines[0].options.activationOverride.condition).toMatch(/^If the worm takes 20 damage/);
  });
});

describe("_multiSaveActivityGeneration - guards", () => {
  it("emits nothing when the enricher authors its own additional activities", () => {
    expect(generate(ARCANE_CANNON, { enricherActivities: [{ init: { name: "Hand built" } }] })).toEqual([]);
  });

  it("still emits when the enricher says its activities sit beside the parsed ones", () => {
    const extras = generate(ARCANE_CANNON, { enricherActivities: [{ init: { name: "Hand built" } }], keepParsedActivities: true });
    expect(extras.map((outline: any) => outline.name)).toEqual(["Frost Shot", "Poison Spray"]);
  });

  it("emits nothing when the enricher turns auto activities off", () => {
    expect(generate(ARCANE_CANNON, { addAutoAdditionalActivities: false })).toEqual([]);
  });

  it("ignores saves that are rows of a random table", () => {
    const text = "<p>Roll on the table.</p><table>"
      + "<tr><td>1</td><td>a DC 15 Constitution saving throw</td></tr>"
      + "<tr><td>2</td><td>a DC 20 Dexterity saving throw</td></tr></table>";

    expect(generate(text)).toEqual([]);
  });

  it("trusts a labelled section list well past the flat cap - an eye ray table is ten modes", () => {
    const text = Array.from({ length: 8 }, (_v, index) =>
      `<p><strong>Mode ${index}.</strong> a DC 1${index} Wisdom saving throw.</p>`).join("");

    expect(generate(text, { skipFirstSection: false })).toHaveLength(8);
  });

  it("reads a die-roll table's rows as lines of the roll above them", () => {
    const text = "<p><em><strong>Dizzy Spores.</strong></em> A DC 12 Constitution saving throw, or the creature reels and must roll a d4 on each of its turns:</p>"
      + "<p><em><strong>1-2.</strong></em> It staggers 10 feet.</p>"
      + "<p><em><strong>3-4.</strong></em> It stands still and repeats the DC 12 Constitution saving throw, ending the effect on itself on a success.</p>";
    const stub: any = { _saveBearingSections: (DDBActivityFactoryMixin.prototype as any)._saveBearingSections };
    expect(stub._saveBearingSections(text)).toEqual([]);
  });

  it("keeps numbered modes when nothing rolls a die for them", () => {
    const text = "<p><strong>1-4.</strong> Spend 1 to 4 charges: a DC 13 Dexterity saving throw.</p>"
      + "<p><strong>5-8.</strong> Spend 5 to 8 charges: a DC 15 Strength saving throw.</p>";
    const stub: any = { _saveBearingSections: (DDBActivityFactoryMixin.prototype as any)._saveBearingSections };
    expect(stub._saveBearingSections(text)).toHaveLength(2);
  });

  it("reads a table's rows as lines of a roll printed with a die count", () => {
    const text = "<p><em><strong>Woozy Gas.</strong></em> A DC 11 Wisdom saving throw, or the creature rolls 1d4 at the start of each of its turns:</p>"
      + "<p><em><strong>1-2.</strong></em> It wanders 5 feet in a random direction.</p>"
      + "<p><em><strong>3-4.</strong></em> It repeats the DC 11 Wisdom saving throw, ending the effect on itself on a success.</p>";
    const stub: any = { _saveBearingSections: (DDBActivityFactoryMixin.prototype as any)._saveBearingSections };
    expect(stub._saveBearingSections(text)).toEqual([]);
  });

  it("keeps numbered modes after a roll that ends its own sentence", () => {
    const text = "<p>At dawn, roll a d6 to recover charges. Choose a mode:</p>"
      + "<p><strong>1-2.</strong> Spend 2 charges: a DC 13 Dexterity saving throw.</p>"
      + "<p><strong>3-6.</strong> Spend 3 charges: a DC 15 Strength saving throw.</p>";
    const stub: any = { _saveBearingSections: (DDBActivityFactoryMixin.prototype as any)._saveBearingSections };
    expect(stub._saveBearingSections(text)).toHaveLength(2);
  });

  it("keeps numbered modes when the die is rolled only after them", () => {
    const text = "<p><strong>1-4.</strong> Spend 1 to 4 charges: a DC 13 Dexterity saving throw.</p>"
      + "<p><strong>5-8.</strong> Spend 5 to 8 charges: a DC 15 Strength saving throw.</p>"
      + "<p><strong>Recharge.</strong> At dawn, roll a d6 to see how many charges return.</p>";
    const stub: any = { _saveBearingSections: (DDBActivityFactoryMixin.prototype as any)._saveBearingSections };
    expect(stub._saveBearingSections(text)).toHaveLength(2);
  });

  it("leaves a document with more sections than the ceiling to an enricher", () => {
    const text = Array.from({ length: 11 }, (_v, index) =>
      `<p><strong>Mode ${index}.</strong> a DC ${10 + index} Wisdom saving throw.</p>`).join("");

    // the ceiling is applied in _saveBearingSections, so nothing downstream sees this as
    // multi-mode at all - the primary keeps its own name and scope
    const stub: any = { _saveBearingSections: (DDBActivityFactoryMixin.prototype as any)._saveBearingSections };
    expect(stub._saveBearingSections(text)).toEqual([]);
    expect(generate(text, { skipFirstSection: false })).toEqual([]);
  });

  it("caps a long run of loose saves, which is far more likely to be a table", () => {
    const text = Array.from({ length: 7 }, (_v, index) =>
      `A DC ${10 + index} Wisdom saving throw.`).join(" ");

    expect(generate(text)).toEqual([]);
    expect(generate(text, { maxExtras: 7 })).toHaveLength(7);
  });

  it("emits nothing for a single-save document", () => {
    expect(generate("<p>A DC 15 Dexterity saving throw.</p>")).toEqual([]);
    expect(generate("")).toEqual([]);
  });

  it("emits once even when a document passes through more than one build path", () => {
    const stub: any = {
      name: "Test Item",
      additionalActivities: [],
      enricher: { addAutoAdditionalActivities: true, additionalActivities: [] },
      _saveBearingSections: (DDBActivityFactoryMixin.prototype as any)._saveBearingSections,
    };
    const run = (): void => (DDBActivityFactoryMixin.prototype as any)
      ._multiSaveActivityGeneration.call(stub, { text: ARCANE_CANNON });

    run();
    run();
    expect(stub.additionalActivities.map((outline: any) => outline.name)).toEqual(["Frost Shot", "Poison Spray"]);
  });

  it("passes noSpellslot through so a spell's extras consume no slot", () => {
    const outlines = generate(ARCANE_CANNON, { noSpellslot: true });

    expect(outlines.every((outline) => outline.options.noSpellslot === true)).toBe(true);
    expect(generate(ARCANE_CANNON)[0].options.noSpellslot).toBeUndefined();
  });
});

describe("flat multi-save targets", () => {
  const base = () => ({
    override: false, prompt: true,
    affects: { count: "", type: "creature", choice: false, special: "" },
    template: { count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "ft" },
  }) as any;
  const target = (scope: { sentence: string; lead: string[] } | undefined) =>
    DDBActivityFactoryMixin.flatSaveTarget(scope, () => base());
  const shape = (t: any) => (t === null ? "inherit" : `${t.template.type} ${t.template.size}`.trim());

  it("reads shapes strictly, not where an area is placed or who is targeted", () => {
    // placed at a point, so a sphere (or a cylinder where it has a height), never an emanation on the monster
    expect(DDBActivityFactoryMixin.areaFromText("Magma erupts from a point it can see within 120 feet of it, creating a 5-foot-radius geyser."))
      .toEqual({ type: "sphere", size: "5", width: "" });
    expect(DDBActivityFactoryMixin.areaFromText("Magma erupts from a point it can see, creating a 20-foot-high, 5-foot-radius geyser."))
      .toEqual({ type: "cylinder", size: "5", width: "" });
    expect(DDBActivityFactoryMixin.areaFromText("A 20-foot-radius cloud of ink extends all around the beast."))
      .toEqual({ type: "radius", size: "20", width: "" });
    expect(DDBActivityFactoryMixin.areaFromText("Each creature within 10 feet of that point must make a DC 17 Dexterity saving throw."))
      .toEqual({ type: "sphere", size: "10", width: "" });
    expect(DDBActivityFactoryMixin.areaFromText("Each creature within 10 feet of the space it left must succeed on a DC 15 Constitution saving throw."))
      .toEqual({ type: "sphere", size: "10", width: "" });
    expect(DDBActivityFactoryMixin.areaFromText("Each creature within 10 feet of it must succeed on a DC 15 Constitution saving throw."))
      .toEqual({ type: "radius", size: "10", width: "" });
    expect(DDBActivityFactoryMixin.areaFromText("A 20-foot radius sphere of insects appears.")?.type).toBe("sphere");
    expect(DDBActivityFactoryMixin.areaFromText("Dust swirls in a cylinder that is 30 feet tall with a 20-foot radius.")?.type).toBe("cylinder");
    expect(DDBActivityFactoryMixin.areaFromText("Each creature in a line 30 feet long and 5 feet wide must"))
      .toEqual({ type: "line", size: "30", width: "5" });
    expect(DDBActivityFactoryMixin.areaFromText("Each enemy within 60 feet of the queen must succeed on a DC 15 Wisdom saving throw."))
      .toEqual({ type: "radius", size: "60", width: "" });
    expect(DDBActivityFactoryMixin.areaFromText("The ceiling collapses above one creature it can see within 120 feet of it.")).toBeNull();
    expect(DDBActivityFactoryMixin.areaFromText("It can target any number of creatures it can see within 90 feet of it.")).toBeNull();
    expect(DDBActivityFactoryMixin.areaFromText("It must succeed on a DC 16 Constitution saving throw or regurgitate all swallowed creatures, which fall prone within 15 feet of it.")).toBeNull();
    // width first, and a line that runs to a target
    expect(DDBActivityFactoryMixin.areaFromText("fire a beam in a 5-foot-wide, 60-foot-long line originating from you"))
      .toEqual({ type: "line", size: "60", width: "5" });
    expect(DDBActivityFactoryMixin.areaFromText("forming a line 5 feet wide that extends out from you to a creature you can see within 120 feet of you"))
      .toEqual({ type: "line", size: "120", width: "5" });
    expect(DDBActivityFactoryMixin.areaFromText("A 100-foot-cone of hoarfrost blasts forth")?.type).toBe("cone");
    // a wall's length and thickness, not the range it is placed within
    expect(DDBActivityFactoryMixin.areaFromText("A wall of grasping vines appears within 120 feet. The wall is up to 60 feet long, 10 feet high, and 5 feet thick."))
      .toEqual({ type: "wall", size: "60", width: "5" });
    expect(DDBActivityFactoryMixin.areaFromText("It conjures a 30-foot-long, 1-foot-thick wall of ice."))
      .toEqual({ type: "wall", size: "30", width: "1" });
    expect(DDBActivityFactoryMixin.areaFromText("The wall can be up to 30 feet long, 30 feet high, and 1 foot thick."))
      .toEqual({ type: "wall", size: "30", width: "1" });
    expect(DDBActivityFactoryMixin.areaFromText("The creature slams into a wall within 60 feet of it.")).toBeNull();
    expect(DDBActivityFactoryMixin.areaFromText("forcing other creatures within 30 feet of you to make a DC 17 Dexterity saving throw"))
      .toEqual({ type: "radius", size: "30", width: "" });
    // the light an item sheds is not the save's area
    expect(DDBActivityFactoryMixin.areaFromText("The flame sheds bright light in a 20-foot radius, and the target must succeed on a DC 13 Wisdom saving throw")).toBeNull();
    expect(DDBActivityFactoryMixin.areaFromText("casting Bright Light in a 20-foot radius", { lightIsArea: true }))
      .toEqual({ type: "radius", size: "20", width: "" });
    // chosen targets near the first one are targets, not an area
    expect(DDBActivityFactoryMixin.areaFromText("the target and up to 2 other targets of your choice within 15 feet of it must make a DC 13 Strength saving throw")).toBeNull();
    // an abbreviated distance
    expect(DDBActivityFactoryMixin.areaFromText("All creatures within 10 ft. of the target space must make a DC 11 Constitution saving throw"))
      .toEqual({ type: "radius", size: "10", width: "" });
  });

  it("decides each save's own target from its sentence and lead-in", () => {
    // the area named before the save
    expect(shape(target({ sentence: "Each creature in the geyser's area must make a DC 15 Dexterity saving throw.", lead: ["Magma erupts, creating a 5-foot-radius geyser."] }))).toBe("radius 5");
    // a single target has no area
    expect(shape(target({ sentence: "The creature must succeed on a DC 15 Dexterity saving throw.", lead: ["The ceiling collapses above one creature."] }))).toBe("");
    // a repeat save has no area, whatever came before
    expect(shape(target({ sentence: "A creature can make a DC 12 Constitution saving throw at the end of each of its turns.", lead: ["Light fills a 20-foot-radius sphere."] }))).toBe("");
    // "in that area" keeps the document's area
    expect(shape(target({ sentence: "Each creature in that area must also succeed on a DC 18 Wisdom saving throw.", lead: [] }))).toBe("inherit");
    expect(target(undefined)).toBeNull();
  });

  it("gives flat extras their own target when the caller reads targets", () => {
    const text = "<p>A cloud fills a 20-foot-radius sphere. Each creature in the cloud must succeed on a DC 15 Constitution saving throw.</p>"
      + "<p>The ceiling collapses above one creature. The creature must succeed on a DC 15 Dexterity saving throw.</p>";
    const outlines = generate(text, {
      primarySave: { ability: ["con"], dc: { calculation: "", formula: "15" } },
      flatTargetFor: () => base(),
    });
    expect(outlines.map((o) => [o.name, o.options.targetOverride?.template.type])).toEqual([["Dex Save", ""]]);
    // without a reader the document's target stays
    expect(generate(text, { primarySave: { ability: ["con"], dc: { calculation: "", formula: "15" } } })[0].options.targetOverride).toBeUndefined();
  });
});
