import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity } from "./_ItemActivities";
import { activityDuration, instantDuration } from "../data/ActivityShapes";

/**
 * Heaven's Herald (Grim Hollow Campaign Guide): once per dawn a Magic action blows a battle call
 * heard 600 feet away, emboldening up to 12 willing creatures within 600 feet for 8 hours: Immunity
 * to the Frightened condition, Advantage on Wisdom saves, and a Hit Point maximum 2d10 higher with
 * the same Hit Points regained (the heal rolls it, and the effect's maximum increase starts at 0 to
 * set to the roll, as Heroes' Feast does). A Fiend or Undead blowing it takes 8d6 Radiant damage.
 */
export default class HeavensHerald extends DDBEnricherData {

  static CALL = "Battle Call";

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.HEAL;
  }

  override get activity(): IDDBActivityData {
    return {
      name: HeavensHerald.CALL,
      activationType: "action",
      activationCondition: "Choose up to 12 willing creatures within 600 feet to become emboldened",
      overrideActivation: true,
      addItemConsume: true,
      targetType: "creature",
      targetCount: "12",
      overrideTarget: true,
      noTemplate: true,
      data: {
        range: { value: "600", units: "ft", special: "", override: true },
        healing: DDBEnricherData.basicDamagePart({ number: 2, denomination: 10, types: ["healing"] }),
        duration: activityDuration({ units: "hour", value: "8" }),
      } as Partial<I5eActivity>,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemActivity("Radiant Backlash", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        activationType: "special",
        activationCondition: "If you are a Fiend or Undead creature, when you blow the trumpet",
        data: {
          damage: { includeBase: false, parts: [DDBEnricherData.basicDamagePart({ number: 8, denomination: 6, types: ["radiant"] })] },
          duration: instantDuration(),
        },
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [{
      name: "Emboldened",
      activityMatch: HeavensHerald.CALL,
      changes: [
        helper.conditionImmunityChange("frightened"),
        helper.advantageAbilitySaveChange("wis"),
        helper.unsignedAddChange("0", 20, "system.attributes.hp.tempmax"),
      ],
      options: {
        transfer: false,
        durationSeconds: 28800,
        description: "Immunity to the Frightened condition and Advantage on Wisdom saving throws. Your Hit Point maximum increases by the rolled 2d10: set this effect's maximum Hit Point change to the roll before applying the same roll as healing, so a creature at full health gains it.",
      },
    }];
  }

}
