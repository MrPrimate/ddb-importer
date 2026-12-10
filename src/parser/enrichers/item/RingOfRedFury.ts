import DDBEnricherData from "../data/DDBEnricherData";
import { itemProperty, itemUses } from "./_ItemActivities";
import { activityDuration, instantDuration } from "../data/ActivityShapes";

/**
 * Ring of Red Fury (Critical Role: Call of the Netherdeep): a swimming speed equal to your walking
 * speed (DDB's modifier) and water breathing while worn. Ruidium Rage, a bonus action once per long
 * rest for 1 minute: Advantage on Strength checks and saves, your proficiency bonus on attack damage,
 * difficult terrain ignored, and immunity to paralyzed and restrained. Using it calls a DC 20
 * Charisma save against ruidium corruption (an exhaustion level on a failure). The parse made the
 * rage itself the save.
 */
export default class RingOfRedFury extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
      name: "Ruidium Rage",
      activationType: "bonus",
      activationCondition: "Make the Ruidium Corruption save as you use it; remove the effect early if you are incapacitated",
      addItemConsume: true,
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      data: {
        duration: activityDuration({ units: "minute", value: "1" }),
      },
    };
  }

  /** DDB's live record has the long rest use (the capture none); the rage spends it, kept across a re-import. */
  override get override(): IDDBOverrideData {
    return itemUses(this, "1", [{ period: "lr", type: "recoverAll", formula: "" }]);
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemProperty("Ruidium Corruption", DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        save: { ability: ["cha"], formula: "20" },
        condition: "When you use Ruidium Rage: on a failure gain an exhaustion level (set it by hand where the effect does not raise it), and become corrupted if you are not already",
        selfTarget: true,
        data: { duration: instantDuration() },
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Ruidium Rage",
        activityMatch: "Ruidium Rage",
        options: { transfer: false, durationSeconds: 60, description: "Advantage on Strength checks and saves, your proficiency bonus on attack damage, difficult terrain costs no extra movement, and immunity to the paralyzed and restrained conditions." },
        changes: [
          helper.advantageAbilityCheckChange("str"),
          helper.advantageAbilitySaveChange("str"),
          ...["mwak", "rwak", "msak", "rsak"].map((type) => helper.unsignedAddChange("@prof", 20, `system.rolls.damage.${type}.bonus`)),
          helper.unsignedAddChange("all", 20, "system.attributes.movement.ignoredDifficultTerrain"),
          helper.conditionImmunityChange("paralyzed"),
          helper.conditionImmunityChange("restrained"),
        ],
      },
      {
        name: "Ruidium Corruption",
        activityMatch: "Ruidium Corruption",
        statuses: ["Exhaustion"],
        options: { transfer: false, durationSeconds: null, expiry: null, description: "You gain 1 exhaustion level, and you become corrupted by ruidium if you are not already." },
      },
    ];
  }

}
