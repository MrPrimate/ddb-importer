import DDBEnricherData from "../data/DDBEnricherData";
import { itemCheck, itemFeature, setItemCastDetails, setItemCastUses } from "./_ItemActivities";
import { activityActivation, activityDuration, limitedUses } from "../data/ActivityShapes";

/**
 * Occultant Abacus (Acquisitions Incorporated), one record for every rank, each property with its
 * own use (the item keeps none):
 * - Read the Kill: 1 minute studying a creature slain in the last 24 hours grants its slayer a d10
 *   to add to one attack roll, ability check or saving throw within the hour. Once per long rest,
 *   or short rest from rank 2 (the short rest here; a rank 1 owner waits for a long rest).
 * - Augury (rank 2) within 5 feet of a creature killed in the last day, once per dawn (DDB's item
 *   spell or the one read from the description).
 * - Bead of Instant Karma (rank 3): a reaction giving Advantage or Disadvantage on a roll a creature
 *   is about to make, once per dawn; it offers either as an effect that AC5e removes after the roll.
 * - Bead of Diverted Karma (rank 4): a reaction when a creature rolls with Disadvantage, granting
 *   another creature a d10 for its next roll within 1 minute, once per dawn.
 * - Correct the Balance (rank 4): an action and a DC 15 Intelligence (Religion) check, usable again
 *   at the next dawn on a failure; a success's seven days are by hand.
 * The d10 effects are an AC5e opt-in bonus that ends after one roll; without AC5e they mark the die.
 */
export default class OccultantAbacus extends DDBEnricherData {

  static AUGURY = "Augury";

  static READ = "Read the Kill";

  static DIVERTED = "Bead of Diverted Karma";

  static INSTANT = "Bead of Instant Karma";

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature(OccultantAbacus.READ, {
        activationType: "minute",
        period: "sr",
        targetCreature: true,
        effects: true,
        condition: "Study a creature killed by your franchise in the last 24 hours; its slayer gains the d10",
        duration: activityDuration({ units: "hour", value: "1" }),
      }),
      itemFeature(OccultantAbacus.INSTANT, {
        activationType: "reaction",
        period: "dawn",
        targetCreature: true,
        effects: true,
        condition: "A creature you can see is about to make an ability check, attack roll or saving throw: Advantage or Disadvantage on it",
      }),
      itemFeature(OccultantAbacus.DIVERTED, {
        activationType: "reaction",
        period: "dawn",
        targetCreature: true,
        effects: true,
        condition: "A creature you can see makes an ability check, attack roll or saving throw with Disadvantage; a different creature gains the d10",
        duration: activityDuration({ units: "minute", value: "1" }),
      }),
      itemCheck("Correct the Balance", {
        ability: "int", skill: "rel", dc: "15", self: true, period: "dawn",
        condition: "Within seven days of a creature's death; after a success, usable again at dawn seven days later",
      }),
    ];
  }

  /** A d10 the creature adds to one attack roll, ability check or saving throw. */
  static d10Effect(name: string, activity: string, description: string): IDDBEffectHint {
    const helper = DDBEnricherData.ChangeHelper;
    const value = `optin; once; bonus=1d10; name=${name}; description=Add the d10 to this roll`;
    return {
      name,
      activityMatch: activity,
      ac5eChanges: ["attack", "check", "save"].map((roll) =>
        helper.ac5eChange(value, 20, `flags.automated-conditions-5e.${roll}.bonus`),
      ),
      options: { transfer: false, durationSeconds: null, expiry: null, description },
    };
  }

  /** Instant Karma's Advantage or Disadvantage on the creature's next d20 roll; AC5e's once ends it after the roll. */
  static karmaEffects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      { name: "Instant Karma: Advantage", change: helper.ruleAdvantageChange("d20"), key: "advantage" },
      { name: "Instant Karma: Disadvantage", change: helper.ruleDisadvantageChange("d20"), key: "disadvantage" },
    ].map(({ name, change, key }) => ({
      name,
      activityMatch: OccultantAbacus.INSTANT,
      changes: [change],
      ac5eChanges: [helper.ac5eChange("once; 1", 20, `flags.automated-conditions-5e.d20.${key}`)],
      options: {
        transfer: false,
        durationSeconds: null,
        expiry: null,
        description: `${key === "advantage" ? "Advantage" : "Disadvantage"} on the ability check, attack roll or saving throw the creature is about to make. Without AC5e, remove this effect after the roll.`,
      },
    }));
  }

  override get effects(): IDDBEffectHint[] {
    return [
      OccultantAbacus.d10Effect(OccultantAbacus.READ, OccultantAbacus.READ, "Once within the hour, add a d10 to one attack roll, ability check or saving throw. Without AC5e, roll it by hand and remove this effect."),
      OccultantAbacus.d10Effect("Diverted Karma", OccultantAbacus.DIVERTED, "Once within 1 minute, add a d10 to one attack roll, ability check or saving throw. Without AC5e, roll it by hand and remove this effect."),
      ...OccultantAbacus.karmaEffects(),
    ];
  }

  override async cleanup(): Promise<void> {
    const data = this.data as { system?: { activities?: Record<string, I5eActivity> } };
    setItemCastUses(data, { limited: [OccultantAbacus.AUGURY], period: "dawn" });
    // the spell's own 1 minute casting time, with the abacus's prerequisite on the card
    setItemCastDetails(data, {
      [OccultantAbacus.AUGURY]: {
        activation: activityActivation({
          type: "minute",
          value: 1,
          condition: "Holding the abacus within 5 feet of a creature killed in the past 24 hours",
        }),
      },
    });
  }

  override get override(): IDDBOverrideData {
    return { retainActivityUseSpent: true, uses: limitedUses({ max: "" }) };
  }

}
