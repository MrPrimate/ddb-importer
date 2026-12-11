import DDBEnricherData from "../data/DDBEnricherData";
import { targetPatch } from "../data/ActivityShapes";

/**
 * The touched Ranged weapon ignores the Loading and Reload properties for 8 hours, so the
 * enchantment removes both. Ammunition teleporting in from the wielder's supply when the weapon
 * runs dry is left to the table.
 */
export default class JethrosInstantReload extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.ENCHANT;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Enchant Weapon",
      noTemplate: true,
      data: {
        target: targetPatch({
          type: "",
          count: "1",
          choice: false,
          special: "A Ranged weapon you touch",
          override: true,
        }),
        restrictions: {
          type: "weapon",
          allowMagical: true,
          categories: ["simpleR", "martialR"],
        },
      },
    };
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        type: "enchant",
        name: "Instant Reload",
        activityMatch: "Enchant Weapon",
        magicalBonus: {
          makeMagical: false,
        },
        options: {
          durationSeconds: 28800,
          description: "This weapon ignores the Loading and Reload properties. When its ammunition is depleted, ammunition you are carrying teleports into it.",
        },
        changes: [
          DDBEnricherData.ChangeHelper.unsignedAddChange("-lod", 20, "system.properties"),
          DDBEnricherData.ChangeHelper.unsignedAddChange("-rel", 20, "system.properties"),
        ],
      },
    ];
  }

}
