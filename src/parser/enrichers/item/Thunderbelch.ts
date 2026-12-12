import DDBEnricherData from "../data/DDBEnricherData";
import utils from "../../../lib/Utils";
import { itemActivity, itemActivityId } from "./_ItemActivities";
import { ACTIVE_CONSUMABLE_OVERRIDE, activeConsumableDrink, activeConsumableEffects } from "./_ActiveConsumable";
import { activityRoll, activitySave, damagePatch, instantDuration, selfRange, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Thunderbelch (Obojima: Tales from the Tall Grass): after you drink it, roll a d4 for the rounds
 * until you must use your action on your turn that round to belch: each other creature within 10 feet
 * makes a DC 14 Constitution save, taking 3d8 Thunder damage and Deafened until the end of your next
 * turn on a failure, half and not Deafened on a success. Drinking is a self-enchantment (see
 * _ActiveConsumable) lasting 5 rounds to the end of your turn, whose riders are Belch Delay (the d4,
 * as an enchant card has no roll) and Belch (the save in a 10-foot emanation).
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
      // a d4 of 4 means a belch on your turn four rounds after drinking. A drinker last in the
      // initiative order has their turn end checked after the round has advanced, so 4 rounds would
      // already have run out by the end of their turn three rounds on: 5 covers either order
      duration: { value: "5", units: "round", expiry: "turnEnd" },
    });
  }

  override get override(): IDDBOverrideData {
    return ACTIVE_CONSUMABLE_OVERRIDE;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemActivity(Thunderbelch.DELAY, DDBEnricherData.ACTIVITY_TYPES.UTILITY, {
        activationType: "special",
        activationCondition: "Roll once after drinking: on your turn that many rounds after the one you drank in, you must Belch",
        data: {
          roll: activityRoll({ formula: "1d4", name: "Rounds" }),
          duration: instantDuration(),
        } as Partial<I5eActivity>,
      }),
      itemActivity(Thunderbelch.BELCH, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        activationType: "action",
        activationCondition: "On your turn in the rolled round you must use your action to belch; apply its effects before using End Thunderbelch",
        noeffect: false,
        noTemplate: false,
        data: {
          save: activitySave({ ability: ["con"], dc: "14" }),
          damage: damagePatch({
            onSave: "half",
            parts: [DDBEnricherData.basicDamagePart({ number: 3, denomination: 8, types: ["thunder"] })],
          }),
          range: selfRange(),
          target: targetPatch({
            type: "creature",
            count: "",
            choice: false,
            special: "Each other creature within 10 feet of you",
            template: templatePatch({ count: "1", contiguous: false, type: "radius", size: "10", units: "ft" }),
            override: true,
          }),
          duration: instantDuration(),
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
        options: { transfer: false, durationSeconds: null, expiry: "sourceEnd", description: "Deafened until the end of the belcher's next turn. If the potion has ended before then, remove this by hand at the end of that turn." },
      },
    ];
  }

}
