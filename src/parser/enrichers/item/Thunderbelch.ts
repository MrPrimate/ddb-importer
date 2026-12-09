import DDBEnricherData from "../data/DDBEnricherData";
import utils from "../../../lib/Utils";
import { itemActivity, itemActivityId } from "./_ItemActivities";
import { ACTIVE_CONSUMABLE_OVERRIDE, activeConsumableDrink, activeConsumableEffects } from "./_ActiveConsumable";

/**
 * Thunderbelch (Obojima: Tales from the Tall Grass): after you drink it, roll a d4 for the rounds
 * until you must use your action on your turn that round to belch: each other creature within 10 feet
 * makes a DC 14 Constitution save, taking 3d8 Thunder damage and Deafened until the end of your next
 * turn on a failure, half and not Deafened on a success. Drinking is a self-enchantment (see
 * _ActiveConsumable) lasting up to 4 rounds, whose riders are Belch Delay (the d4, as an enchant
 * card has no roll) and Belch (the save in a 10-foot emanation).
 */
export default class Thunderbelch extends DDBEnricherData {

  static DELAY = "Belch Delay";

  static BELCH = "Belch";

  static EFFECT_ID = utils.namedIDStub("Thunderbelch", { prefix: "eff" });

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.ENCHANT;
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get activity(): IDDBActivityData {
    return activeConsumableDrink({
      activationType: "bonus",
      // a bare round count runs out as round 4 starts, before a belch rolled for round 4 can happen
      duration: { value: "4", units: "round", expiry: "turnEnd" },
    });
  }

  override get override(): IDDBOverrideData {
    return ACTIVE_CONSUMABLE_OVERRIDE;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemActivity(Thunderbelch.DELAY, DDBEnricherData.ACTIVITY_TYPES.UTILITY, {
        activationType: "special",
        activationCondition: "Roll once after drinking: on your turn in that round you must Belch",
        data: {
          roll: { formula: "1d4", name: "Rounds", prompt: false, visible: true },
          duration: { value: "", units: "inst", special: "", override: true },
        } as Partial<I5eActivity>,
      }),
      itemActivity(Thunderbelch.BELCH, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        activationType: "action",
        activationCondition: "On your turn in the rolled round you must use your action to belch; apply its effects before using End Thunderbelch",
        noeffect: false,
        noTemplate: false,
        data: {
          save: { ability: ["con"], dc: { calculation: "", formula: "14" } },
          damage: {
            onSave: "half",
            parts: [DDBEnricherData.basicDamagePart({ number: 3, denomination: 8, types: ["thunder"] })],
          },
          range: { value: null, units: "self", special: "", override: true },
          target: {
            override: true,
            affects: { type: "creature", count: "", choice: false, special: "Each other creature within 10 feet of you" },
            template: { contiguous: false, type: "radius", size: "10", units: "ft", count: "1" },
          },
          duration: { value: "", units: "inst", special: "", override: true },
        } as Partial<I5eActivity>,
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      ...activeConsumableEffects({
        name: "Thunderbelch",
        endName: "End Thunderbelch",
        effectId: Thunderbelch.EFFECT_ID,
        description: "A thunderous belch is building: roll a d4 for the rounds until it comes, and on your turn that round you must use your action to release it.",
        activityRiders: [itemActivityId(Thunderbelch.DELAY), itemActivityId(Thunderbelch.BELCH)],
      }),
      {
        name: "Thunderbelch: Deafened",
        statuses: ["Deafened"],
        activityMatch: Thunderbelch.BELCH,
        options: { transfer: false, durationSeconds: null, expiry: "sourceEnd", description: "Deafened until the end of the belcher's next turn." },
      },
    ];
  }

}
