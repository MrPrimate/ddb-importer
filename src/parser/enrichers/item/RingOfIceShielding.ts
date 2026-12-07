import DDBEnricherData from "../data/DDBEnricherData";
import { itemProperty } from "./_ItemActivities";

/**
 * Ring of Ice-Shielding (Northlands Worldbook), 3 charges (1d3 at dawn). Ice Wall (Reaction, 1
 * charge), when you are attacked or must make a Dexterity save: a wall of ice giving Three-Quarters
 * Cover (+5 AC and Dexterity saves) against it. If the attack misses or the save succeeds the wall
 * explodes (Ice Wall Explosion): 1d6 Piercing and 1d6 Cold to each enemy adjacent to it. The parse
 * made the reaction the explosion's damage.
 */
export default class RingOfIceShielding extends DDBEnricherData {

  static WALL = "Ice Wall";

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: RingOfIceShielding.WALL,
      activationType: "reaction",
      activationCondition: "You are the target of an attack or must make a Dexterity saving throw: a 5-foot square, 1-foot-thick wall of ice gives you Three-Quarters Cover",
      overrideActivation: true,
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      data: { duration: { value: "", units: "inst", special: "", override: true } } as Partial<I5eActivity>,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemProperty("Ice Wall Explosion", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        condition: "The attack misses or you succeed on the save: the wall explodes, hitting each enemy adjacent to it",
        damageParts: [
          DDBEnricherData.basicDamagePart({ number: 1, denomination: 6, type: "piercing" }),
          DDBEnricherData.basicDamagePart({ number: 1, denomination: 6, type: "cold" }),
        ],
        targetCount: "",
        range: { value: null, units: "spec", special: "Enemies adjacent to the wall" },
        noeffect: true,
        data: { duration: { value: "", units: "inst", special: "", override: true } } as Partial<I5eActivity>,
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [{
      name: "Ice Wall: Three-Quarters Cover",
      activityMatch: RingOfIceShielding.WALL,
      changes: [
        helper.signedAddChange("5", 20, "system.attributes.ac.bonus"),
        helper.signedAddChange("5", 20, "system.abilities.dex.bonuses.save"),
      ],
      options: {
        transfer: false,
        // ends with the turn of the triggering attack or effect
        durationSeconds: null,
        expiry: "turnEnd",
        description: "Three-Quarters Cover from the wall of ice against the triggering attack or Dexterity saving throw. Delete this effect once it is resolved.",
      },
    }];
  }

}
