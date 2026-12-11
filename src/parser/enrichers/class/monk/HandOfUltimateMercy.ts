import DDBEnricherData from "../../data/DDBEnricherData";
import type DDBClassFeatureEnricher from "../../DDBClassFeatureEnricher";
import { itemUsesTarget, rangePatch } from "../../data/ActivityShapes";

export default class HandOfUltimateMercy extends DDBEnricherData<DDBClassFeatureEnricher> {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.HEAL;
  }

  /**
   * @returns {DDBActivityData | null}
   */
  override get activity(): IDDBActivityData {
    return {
      name: "Hand of Ultimate Mercy",
      // "As a Magic action" (2024) / "As an action" (2014)
      activationType: "action",
      targetType: "creature",
      addItemConsume: true,
      itemConsumeTargetName: this.ddbEnricher.isClass2014("Monk") ? "Ki" : "Monk's Focus",
      itemConsumeValue: 5,
      additionalConsumptionTargets: [
        itemUsesTarget(),
      ],
      data: {
        range: rangePatch({ units: "touch" }),
        healing: DDBEnricherData.basicDamagePart({
          number: 4,
          denomination: 10,
          bonus: "@abilities.wis.mod",
          type: "healing",
        }),
      },
    };
  }

  /**
   * @returns {DDBOverrideData | null}
   */
  override get override(): IDDBOverrideData {
    return {
      replaceActivityUses: true,
      data: {
        flags: {
          ddbimporter: {
            skipScale: true,
          },
        },
      },
    };
  }

}
