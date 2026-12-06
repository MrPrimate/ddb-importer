import DDBEnricherData from "../data/DDBEnricherData";
import { itemCheck, itemFeature, itemProperty } from "./_ItemActivities";

/**
 * Nunchaku (Heliana's Guide to Monster Hunting: Part 1): Flourish, before your first attack when you
 * take the Attack action wielding them in two hands, is a DC 13 Dexterity check (adding your
 * Proficiency Bonus if proficient with the weapon). Success gives +2 to the first attack roll this
 * turn (an AC5e one-use bonus, or an effect to remove after it without AC5e); failure deals
 * bludgeoning damage equal to your Proficiency Bonus to you.
 */
export default class Nunchaku extends DDBEnricherData {

  static SUCCESS = "Flourish: Success";

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const flourish = itemCheck("Flourish", {
      ability: "dex",
      dc: "13",
      activationType: "special",
      self: true,
      condition: "Wielding them in two hands, when you take the Attack action, before your first attack",
    });
    // the check adds the Proficiency Bonus for a wielder proficient with the weapon
    foundry.utils.setProperty(flourish, "build.checkOverride.bonus", "@item.prof.flat");
    return [
      flourish,
      itemFeature(Nunchaku.SUCCESS, { condition: "The Flourish check succeeds", effects: true }),
      itemProperty("Flourish: Failure", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        damageParts: [DDBEnricherData.basicDamagePart({ bonus: "@prof", types: ["bludgeoning"] })],
        condition: "The Flourish check fails",
        selfTarget: true,
        noeffect: true,
      }),
    ];
  }

  // +2 to the first attack roll of any kind this turn: AC5e spends it on that roll; without AC5e,
  // every attack type until the end of the turn, removed by hand after the first
  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    const options = { transfer: false, durationSeconds: null, expiry: "turnEnd" as const };
    return [
      {
        name: "Flourish",
        activityMatch: Nunchaku.SUCCESS,
        ac5eOnly: true,
        options: { ...options, description: "+2 to the first attack roll you make this turn." },
        ac5eChanges: [helper.ac5eChange("bonus=2; usesCount=1; name=Flourish", 20, "flags.automated-conditions-5e.attack.bonus")],
      },
      {
        name: "Flourish",
        activityMatch: Nunchaku.SUCCESS,
        ac5eNever: true,
        options: { ...options, description: "+2 to the first attack roll you make this turn. Remove this effect after it." },
        changes: ["mwak", "rwak", "msak", "rsak"].map((type) => helper.signedAddChange("2", 20, `system.rolls.attack.${type}.bonus`)),
      },
    ];
  }

}
