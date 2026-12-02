import * as ClassEnrichers from "../../../src/parser/enrichers/class/_module";
import * as ItemEnrichers from "../../../src/parser/enrichers/item/_module";
import { makeEnricherData } from "../../_fixtures/ddb/factories";
import { installActivityConfigStubs } from "../../_fixtures/ddb/stubs";

const {
  DestinedLeader, LeadershipDice, DemoralizationDice, InspiredWarrior, Warcry,
  MartialAdvantage, FleetingStrikers, WolfpackTactics, InspiredZeal, TirelessLeader,
  BattlefieldPresence, CallToArms, GhostsOfTheWild, SavageMomentum, TacticalInsight,
} = ClassEnrichers.Warlord;

beforeAll(() => {
  installActivityConfigStubs();
});

/** A level `level` Warlord of the given Presence, as DDB's character payload lists it. */
function warlord(level: number, subclass: string, features: string[] = []): Record<string, any> {
  return {
    classes: [{
      level,
      isStartingClass: true,
      definition: { id: 2937594, name: "Warlord", classFeatures: [] },
      subclassDefinition: { id: 1, name: subclass, classFeatures: [] },
      classFeatures: features.map((name) => ({ definition: { name, requiredLevel: 1 } })),
    }],
  };
}

/**
 * The muncher parses each Presence through the level 20 mule, and the class compendium keeps one
 * shared copy of each base-class feature, so the mule's level, Charisma and Presence features must
 * not reach munched documents. The class audit replays the stubs as character imports and cannot
 * see this branch.
 */
describe("Warlord enrichers when munching", () => {
  const munch = (Enricher: any, subclass: string, extra: Record<string, any> = {}) => makeEnricherData(Enricher, {
    klass: "Warlord",
    subKlass: subclass,
    character: warlord(20, subclass),
    rawCharacter: { type: "character", system: { abilities: { cha: { value: 20 } } } },
    ddbParser: { isMuncher: true },
    ...extra,
  });

  it("keeps Destined Leader's own pool and the plain Leadership Dice formula", () => {
    const destined = munch(DestinedLeader, "Noble’s Presence") as any;
    expect(destined.folded).toBe(false);
    expect(destined.override.uses.max).toMatch(/^@scale\.[a-z-]+\.bonus-leadership-dice$/);
    const pool = munch(LeadershipDice, "Noble’s Presence") as any;
    expect(pool.maxFormula).toBe("@classes.warlord.levels");
  });

  it("starts the gained pools on their formulas, not the mule's numbers", () => {
    const demoralization = munch(DemoralizationDice, "Dreadlord’s Presence") as any;
    expect(demoralization.override.uses).toMatchObject({ max: "@classes.warlord.levels", spent: 20 });
    const inspired = munch(InspiredWarrior, "Paragon’s Presence") as any;
    expect(inspired.override.uses).toMatchObject({ max: "max(1, @abilities.cha.mod)", spent: 20 });
  });

  it("gives Warcry its base range", () => {
    const warcry = munch(Warcry, "Chieftain’s Presence", { isAction: true }) as any;
    expect(warcry.warcryRange).toBe(20);
  });

  it("keeps the mule's Booming Shout range and Charismatic Leadership out of Tireless Leader", () => {
    const features = ["Booming Shout", "Charismatic Leadership"];
    const rallying = (enricher: any) => enricher.additionalActivities.find((a: any) => a.init.name === "Rallying Mark (d4s)");
    const munched = rallying(munch(TirelessLeader, "Noble’s Presence", { character: warlord(20, "Noble’s Presence", features) }));
    expect(munched.overrides.rangeValue).toBe(60);
    expect(JSON.stringify(munched.build.damageParts)).not.toContain("@abilities.cha.mod");
    const imported = rallying(makeEnricherData(TirelessLeader, { klass: "Warlord", character: warlord(20, "Noble’s Presence", features) }));
    expect(imported.overrides.rangeValue).toBe(120);
    expect(JSON.stringify(imported.build.damageParts)).toContain("@abilities.cha.mod");
  });
});

describe("Warlord enrichers on a character import", () => {
  it("folds Destined Leader into the Noble's Leadership Dice pool", () => {
    const destined = makeEnricherData(DestinedLeader, { klass: "Warlord", character: warlord(9, "Noble’s Presence") }) as any;
    expect(destined.folded).toBe(true);
    const pool = makeEnricherData(LeadershipDice, { klass: "Warlord", character: warlord(9, "Noble’s Presence") }) as any;
    expect(pool.maxFormula).toMatch(/^@classes\.warlord\.levels \+ @scale\.[a-z-]+\.bonus-leadership-dice$/);
  });

  it("starts the gained pools empty against numeric maxima, so the first gain shows one die", () => {
    const demoralization = makeEnricherData(DemoralizationDice, { klass: "Warlord", character: warlord(8, "Dreadlord’s Presence") }) as any;
    expect(demoralization.override.uses).toMatchObject({ max: "8", spent: 8 });
    const inspired = makeEnricherData(InspiredWarrior, {
      klass: "Warlord",
      character: warlord(11, "Paragon’s Presence"),
      rawCharacter: { type: "character", system: { abilities: { cha: { value: 16 } } } },
    }) as any;
    expect(inspired.override.uses).toMatchObject({ max: "3", spent: 3 });
  });
});

/** Module-only automation the audits cannot see (they run with no modules). */
describe("Warlord module effects", () => {
  const ac5eValue = (enricher: any): string => enricher.effects[0].ac5eChanges[0].value;

  it("offers the rider damage as AC5e once per turn opt-ins on the feature only", () => {
    const martial = makeEnricherData(MartialAdvantage, { klass: "Warlord" }) as any;
    expect(martial.effects[0]).toMatchObject({ ac5eOnly: true, options: { transfer: true } });
    expect(ac5eValue(martial)).toBe("bonus=2d6; oncePerTurn; optin; weapon && checkNearby(opponentId, 'different', 5, {count: (distance <= 5 ? 2 : 1)})");
    expect(ac5eValue(makeEnricherData(FleetingStrikers, { klass: "Warlord" }))).toBe("bonus=1d10; oncePerTurn; optin; hasAttack && (!combat.active || isTurn)");
    expect(ac5eValue(makeEnricherData(WolfpackTactics, { klass: "Warlord" }))).toBe("bonus=1d12; oncePerTurn; optin; hasAttack");
    // the same-named DDB action must not build a second copy
    expect((makeEnricherData(WolfpackTactics, { klass: "Warlord", isAction: true }) as any).effects).toEqual([]);
  });

  it("keeps AC5e values free of the words AC5e reads as a disposition filter", () => {
    for (const Enricher of [MartialAdvantage, FleetingStrikers, WolfpackTactics]) {
      expect(ac5eValue(makeEnricherData(Enricher, { klass: "Warlord" }))).not.toMatch(/allies|enemies/i);
    }
  });

  it("ends the one-attack Advantage and Disadvantage effects after that attack with AC5e as well as DAE", () => {
    const effects = [
      makeEnricherData(BattlefieldPresence, { klass: "Warlord", data: { name: "Battlefield Presence (Ghosts of the Wild)" } }),
      makeEnricherData(GhostsOfTheWild, { klass: "Warlord" }),
      makeEnricherData(CallToArms, { klass: "Warlord" }),
      makeEnricherData(SavageMomentum, { klass: "Warlord" }),
      makeEnricherData(TacticalInsight, { klass: "Warlord" }),
    ].map((enricher: any) => enricher.effects[0]);
    for (const effect of effects) {
      expect(effect.daeSpecialDurations).toEqual(["1Attack"]);
      expect(effect.ac5eChanges).toHaveLength(1);
      expect(effect.ac5eChanges[0].value).toBe("once; 1");
      expect(effect.ac5eChanges[0].key).toBe(effect.name.startsWith("Tactical Insight")
        ? "flags.automated-conditions-5e.attack.disadvantage"
        : "flags.automated-conditions-5e.attack.advantage");
    }
  });

  it("makes Inspired Zeal a 30 foot aura on the warlord and allies", () => {
    const aura = (makeEnricherData(InspiredZeal, { klass: "Warlord" }) as any).effects.find((e: any) => e.auraeffectsOnly);
    expect(aura.auraeffects).toMatchObject({ applyToSelf: true, distanceFormula: "30", disposition: 1 });
    // a weapon-attack damage rule, so an Unarmed Strike (mwak in dnd5e) gets no die
    expect(aura.changes).toHaveLength(1);
    expect(aura.changes[0]).toMatchObject({ key: "damage", type: "dnd5e.bonus", value: "1d4[radiant]" });
    expect(JSON.stringify(aura.changes[0].conditions)).toContain("roll.attack.classification");
    const region = (makeEnricherData(InspiredZeal, { klass: "Warlord" }) as any).effects.find((e: any) => e.auraeffectsNever);
    expect(region.changes).toEqual(aura.changes);
  });

  it("gives Dauntless Standard Advantage on saves against Frightened through AC5e", () => {
    const effects = (makeEnricherData(ItemEnrichers.DauntlessStandard) as any).effects;
    expect(effects.map((e: any) => e.ac5eChanges[0].value)).toEqual(["riderStatuses.frightened", "riderStatuses.frightened"]);
    // the save to end the condition is an opt-in on both effects
    for (const effect of effects) {
      expect(effect.ac5eChanges[1].value).toBe(
        "optin; name=Dauntless Standard; description=A saving throw to end the Frightened condition; rollingActor.statuses.frightened && !riderStatuses.frightened",
      );
    }
    expect(effects.find((e: any) => e.auraeffectsOnly).auraeffects).toMatchObject({
      applyToSelf: true,
      distanceFormula: "30",
      script: `!sourceToken.actor.statuses.has("frightened") && !sourceToken.actor.statuses.has("incapacitated")`,
    });
  });
});
