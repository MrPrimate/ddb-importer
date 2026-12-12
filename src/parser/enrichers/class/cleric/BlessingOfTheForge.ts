import DDBEnricherData from "../../data/DDBEnricherData";
import { equipmentRestrictions, weaponRestrictions } from "../../data/ActivityShapes";

export default class BlessingOfTheForge extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Weapon Enchantment",
      type: DDBEnricherData.ACTIVITY_TYPES.ENCHANT,
      activationType: "special",
      noTemplate: true,
      targetType: "self",
      data: {
        restrictions: weaponRestrictions(),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        duplicate: true,
        overrides: {
          name: "Armor Enchantment",
          data: {
            restrictions: equipmentRestrictions({ categories: ["heavy", "light", "medium"] }),
          },
        },
      },
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        type: "enchant",
        name: "Forged Weapon",
        activityMatch: "Weapon Enchantment",
        magicalBonus: {
          makeMagical: true,
          bonus: "1",
          nameAddition: " (Forged)",
        },
        // changes: [
        //   DDBEnricherData.ChangeHelper.addChange("1", 20, "activities[attack].attack.bonus"),
        //   DDBEnricherData.ChangeHelper.addChange("1", 20, "activities[attack].damage.bonus"),
        // ],
        options: {
          durationSeconds: 86400,
        },
      },
      {
        type: "enchant",
        name: "Forged Armor",
        activityMatch: "Armor Enchantment",
        magicalBonus: {
          makeMagical: true,
          nameAddition: " (Forged)",
        },
        changes: [
          DDBEnricherData.ChangeHelper.unsignedAddChange("1", 20, "system.attributes.ac.bonus"),
        ],
        options: {
          durationSeconds: 86400,
        },
      },
    ];
  }

}

