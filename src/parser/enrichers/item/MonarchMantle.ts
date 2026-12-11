import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature } from "./_ItemActivities";
import { feetRange, specialDuration } from "../data/ActivityShapes";

/**
 * Monarch Mantle (The Griffon's Saddlebag: Book Two): a bonus action gives a 30-foot fly speed until
 * the end of your turn (Butterfly Wings, in place of DDB's permanent fly speed, and spending no
 * charge). 3 charges, 1d3 back at dawn (DDB's): when a creature you can see hits you, your reaction
 * and a charge halve the attack's damage and teleport you up to 15 feet (Butterfly Flourish); attack
 * rolls against you have Disadvantage while you stay in that space until the end of the turn.
 */
export default class MonarchMantle extends DDBEnricherData {

  static WINGS = "Butterfly Wings";

  static FLOURISH = "Butterfly Flourish";

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature(MonarchMantle.WINGS, {
        activationType: "bonus",
        condition: "The cloak flaps behind you like butterfly wings",
        duration: specialDuration("Until the end of your turn"),
        effects: true,
      }),
      itemFeature(MonarchMantle.FLOURISH, {
        type: DDBEnricherData.ACTIVITY_TYPES.TELEPORT,
        activationType: "reaction",
        condition: "A creature you can see hits you with an attack: take half the attack's damage and teleport up to 15 feet to an unoccupied space you can see, reappearing in a flourish of butterflies",
        charges: "1",
        range: feetRange("15"),
        duration: specialDuration("Until the end of the current turn"),
        effects: true,
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Monarch Mantle: Butterfly Wings",
        activityMatch: MonarchMantle.WINGS,
        changes: [helper.upgradeChange("30", 20, "system.attributes.movement.speeds.fly")],
        options: { transfer: false, durationSeconds: null, expiry: "turnEnd", description: "A flying speed of 30 feet until the end of your turn." },
      },
      {
        name: "Monarch Mantle: Butterfly Flourish",
        activityMatch: MonarchMantle.FLOURISH,
        ac5eChanges: [helper.ac5eChange("1", 20, "flags.automated-conditions-5e.grants.attack.disadvantage")],
        options: {
          transfer: false,
          // the reaction comes on the attacker's turn, so the effect starts on (and ends with) that turn
          durationSeconds: null,
          expiry: "turnEnd",
          description: "Attack rolls against you have Disadvantage while you remain in the space where you reappeared, until the end of the current turn. Remove this effect if you leave that space.",
        },
      },
    ];
  }

}
