import DDBEnricherData from "../data/DDBEnricherData";
import { castFallbacks, dropAutoChanges, dropCastFallbacks, itemProperty, setItemCastDetails } from "./_ItemActivities";

/**
 * Circlet of the Huntsman's Third Eye (The Griffon's Saddlebag: Book One): Advantage on Wisdom
 * (Survival) checks (DDB's). 5 charges, all back at dusk (DDB's): a bonus action and a charge cast
 * hunter's mark (DDB's cast, retimed), with Advantage on its Concentration saves (by hand), and a
 * bonus action and a charge, or one more charge with the cast, give Truesight 120 feet for 1 minute
 * (Third Eye, in place of DDB's always-on Truesight). Curse: a 1 on an attack roll or ability check
 * deals you 1d6 psychic damage (Scornful Gaze).
 */
export default class CircletOfTheHuntsmansThirdEye extends DDBEnricherData {

  static CAST_CONDITION = "While wearing the circlet. You have Advantage on Constitution saves to keep Concentration on it";

  static EYE = "Third Eye";

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: CircletOfTheHuntsmansThirdEye.EYE,
      activationType: "bonus",
      activationCondition: "While wearing the circlet, or as part of casting hunter's mark from it for 1 more charge",
      overrideActivation: true,
      addItemConsume: true,
      itemConsumeValue: "1",
      targetType: "self",
      rangeSelf: true,
      data: {
        duration: { value: "1", units: "minute", special: "", override: true },
      },
    };
  }

  get itemActivities(): IDDBAdditionalActivity[] {
    return [
      itemProperty("Scornful Gaze", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        condition: "While cursed by the circlet, whenever you roll a 1 on an attack roll or ability check",
        damageParts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 6, type: "psychic" })],
        selfTarget: true,
        noeffect: true,
        data: { duration: { value: "", units: "inst", special: "", override: true } },
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [{
      name: "Circlet of the Huntsman's Third Eye: Truesight",
      activityMatch: CircletOfTheHuntsmansThirdEye.EYE,
      changes: [DDBEnricherData.ChangeHelper.upgradeChange("120", 20, "system.attributes.senses.ranges.truesight")],
      options: {
        transfer: false,
        durationSeconds: 60,
        description: "Truesight with a range of 120 feet.",
      },
    }];
  }

  override get override(): IDDBOverrideData {
    return {
      func: ({ enricher }) => dropAutoChanges(enricher.data, ["system.attributes.senses.ranges.truesight"]),
    };
  }

  // fallbacks for DDB's casts, dropped in cleanup when the spell links
  get castFallbackActivities(): IDDBAdditionalActivity[] {
    return castFallbacks([{ spell: "Hunter's Mark", charges: 1, activationType: "bonus", condition: CircletOfTheHuntsmansThirdEye.CAST_CONDITION }]);
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.stopDefaultActivity) return [];
    return [...this.itemActivities, ...this.castFallbackActivities];
  }

  override async cleanup(): Promise<void> {
    setItemCastDetails(this.data, {
      "Hunter's Mark": { activation: { type: "bonus", value: 1, condition: CircletOfTheHuntsmansThirdEye.CAST_CONDITION } },
    });
    dropCastFallbacks(this, ["Hunter's Mark"]);
  }

}
