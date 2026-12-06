import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature, itemProperty, itemUses } from "./_ItemActivities";

/**
 * Uror's Shears (Northlands Sagas): an action cuts through 5 feet of any single object. Against a
 * living creature the shears are a magic weapon (+1 to hit, 1 Force damage); a creature they damage
 * makes a DC 18 Constitution save, vanishing forever on a failure and taking 10d10 Force on a success
 * (a damage roll of its own, as a save's damage would also roll on the failure).
 * They vanish after hitting a creature or finishing a cut: one use, spent by the save, deleted by hand
 * (the save runs after the hit, so an auto-deleting consumable would take the damage roll with it).
 */
export default class UrorsShears extends DDBEnricherData {

  static CUT = "Cut the Thread";
  static HOLDS = "The Thread Holds";

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.ATTACK;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Snip",
      activationType: "action",
      overrideActivation: true,
      noConsumeTargets: true,
      allowCritical: true,
      data: {
        attack: { ability: "str", bonus: "1", flat: false, type: { value: "melee", classification: "weapon" } },
        damage: { includeBase: false, parts: [DDBEnricherData.basicDamagePart({ bonus: "1", types: ["force"] })] },
        range: { value: "5", units: "ft", special: "", override: true },
        duration: { value: "", units: "inst", special: "", override: true },
        target: { override: true, affects: { type: "creature", count: "1", choice: false, special: "" }, template: { type: "", size: "", units: "ft", count: "", contiguous: false } },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemProperty(UrorsShears.CUT, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        condition: "A creature the shears damage: on a failure its thread of fate is cut and it vanishes forever; on a success roll The Thread Holds. The shears then vanish (delete the item)",
        save: { ability: ["con"], formula: "18" },
        charges: "1",
        range: { value: null, units: "spec", special: "The creature the shears hit" },
        noeffect: true,
        data: { duration: { value: "", units: "inst", special: "", override: true } },
      }),
      itemProperty(UrorsShears.HOLDS, DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        condition: "When the creature succeeds on its Cut the Thread save",
        damageParts: [DDBEnricherData.basicDamagePart({ number: 10, denomination: 10, types: ["force"] })],
        range: { value: null, units: "spec", special: "The creature the shears hit" },
        noeffect: true,
        data: { duration: { value: "", units: "inst", special: "", override: true } },
      }),
      itemFeature("Fated Edge", {
        activationType: "action",
        condition: "Cut through 5 feet of any single object the shears touch, continuing with your action on later turns and changing direction as you go. Once the object is cut through (or a number of 5-foot squares equal to your Proficiency Bonus), the shears vanish (delete the item)",
        range: { value: "5", units: "ft" },
      }),
    ];
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "1");
  }

}
