import DDBEnricherData from "../data/DDBEnricherData";
import { slotFreeActivity } from "./_SlotFreeActivity";
import { activityActivation, weaponRestrictions } from "../data/ActivityShapes";

/**
 * Swift Quiver: the enchant marks the ranged weapon as needing no ammunition for the minute, matching the SRD; the cast itself stays a utility.
 */
export default class SwiftQuiver extends DDBEnricherData {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Enchant Weapon",
        type: DDBEnricherData.ACTIVITY_TYPES.ENCHANT,
        activation: activityActivation({
          type: "bonus",
          condition: "Apply to the ranged weapon that uses the quiver's ammunition",
        }),
        target: null,
        build: {
          generateRange: false,
          generateEnchant: true,
        },
        overrides: {
          targetType: "self",
          noTemplate: true,
          data: {
            restrictions: weaponRestrictions({
              categories: ["simpleR", "martialR"],
              properties: ["amm"],
              allowMagical: true,
            }),
          },
        },
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        type: "enchant",
        name: "Endless Ammunition",
        activityMatch: "Enchant Weapon",
        magicalBonus: {
          nameAddition: " (Swift)",
        },
        changes: [
          DDBEnricherData.ChangeHelper.unsignedAddChange("-amm", 20, "system.properties"),
        ],
        options: {
          durationSeconds: 60,
        },
      },
    ];
  }

}
