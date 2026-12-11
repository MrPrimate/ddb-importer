import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { itemFeature, itemProperty } from "./_ItemActivities";
import { feetRange, specialDuration } from "../data/ActivityShapes";

/**
 * Aciurgist's Blade (The Griffon's Saddlebag: Book Two), a paladin's glaive: Lay on Hands reaches 5
 * feet further. Once per turn, a Divine Smite through it inflicts one effect until the start of your
 * next turn, plus one more per slot level above 1st, each at most once: Disadvantage on the target's
 * next attack, speed reduced by 10 feet, the next attack against it with Advantage, no regaining hit
 * points, or an extra 1d8 necrotic or radiant the next time it takes damage. DDB's "Restriction"
 * attacks carried that 1d8 on every hit; it is a separate damage roll now.
 */
export default class AciurgistsBlade extends WeaponProperties {

  static RIDERS = "Smite Riders";

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature(AciurgistsBlade.RIDERS, {
        condition: "Once on each of your turns, when you expend a spell slot on Divine Smite with this glaive: apply one effect, plus one for each slot level above 1st, each no more than once",
        targetCreature: true,
        duration: specialDuration("Until the start of your next turn"),
        effects: true,
      }),
      itemProperty("Lingering Smite", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        damageParts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 8, types: ["necrotic", "radiant"] })],
        condition: "If you chose this smite effect: the next time the target takes damage before the start of your next turn",
        range: feetRange("10"),
        noeffect: true,
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    const options = (description: string) => ({ transfer: false, durationSeconds: 6, expiry: "sourceStart" as const, description });
    return [
      {
        name: "Aciurgist's Smite: Faltering",
        activityMatch: AciurgistsBlade.RIDERS,
        ac5eOnly: true,
        // AC5e removes the effect after that one roll
        ac5eChanges: [helper.ac5eChange("usesCount=1; 1", 20, "flags.automated-conditions-5e.attack.disadvantage")],
        options: options("Disadvantage on the next attack roll it makes."),
      },
      {
        name: "Aciurgist's Smite: Faltering",
        activityMatch: AciurgistsBlade.RIDERS,
        ac5eNever: true,
        changes: [helper.disadvantageAttackChange()],
        options: options("Disadvantage on the next attack roll it makes; remove this effect after that roll."),
      },
      {
        name: "Aciurgist's Smite: Hobbled",
        activityMatch: AciurgistsBlade.RIDERS,
        changes: [helper.movementBonusChange("-10")],
        options: options("Speed reduced by 10 feet."),
      },
      {
        name: "Aciurgist's Smite: Exposed",
        activityMatch: AciurgistsBlade.RIDERS,
        ac5eChanges: [helper.ac5eChange("usesCount=1; 1", 20, "flags.automated-conditions-5e.grants.attack.advantage")],
        midiChanges: [helper.signedAddChange("1", 20, "flags.midi-qol.grants.advantage.attack.all")],
        options: options("The next attack roll made against it has Advantage; remove this effect after that roll."),
      },
      {
        name: "Aciurgist's Smite: Unmending",
        activityMatch: AciurgistsBlade.RIDERS,
        changes: [helper.damageImmunityChange("healing")],
        options: options("Can't regain hit points."),
      },
    ];
  }

}
