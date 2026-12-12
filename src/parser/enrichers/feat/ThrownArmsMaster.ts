import DDBEnricherData from "../data/DDBEnricherData";
import { weaponRestrictions } from "../data/ActivityShapes";

/**
 * Tal'Dorei Reborn Thrown Arms Master. The thrown property and ranges are per weapon, so they are
 * enchantments the player applies to each weapon they carry: melee weapons gain the thrown property
 * at the one or two handed range, and thrown weapons gain +20 / +40 feet. DDB's Weapon Return
 * action stays as a utility.
 */
export default class ThrownArmsMaster extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.ENCHANT;
  }

  override get useDefaultAdditionalActivities(): boolean {
    return true;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Thrown Arms",
      activationType: "special",
      activationCondition: "Choose the option that matches the weapon",
      data: {
        restrictions: weaponRestrictions({ allowMagical: true }),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    const thrownProperty = (name: string, short: string, long: string) => ({
      type: "enchant" as const,
      name: `Thrown Arms: ${name}`,
      activityMatch: "Thrown Arms",
      options: {
        description: `This weapon has the thrown property (range ${short}/${long} ft.) for a Thrown Arms Master.`,
      },
      changes: [
        DDBEnricherData.ChangeHelper.unsignedAddChange("thr", 20, "system.properties"),
        DDBEnricherData.ChangeHelper.upgradeChange(short, 20, "system.range.value"),
        DDBEnricherData.ChangeHelper.upgradeChange(long, 20, "system.range.long"),
        DDBEnricherData.ChangeHelper.overrideChange("ft", 20, "system.range.units"),
      ],
    });
    return [
      thrownProperty("One-Handed Melee", "20", "60"),
      thrownProperty("Two-Handed Melee", "15", "30"),
      {
        type: "enchant",
        name: "Thrown Arms: Thrown Weapon",
        activityMatch: "Thrown Arms",
        options: {
          description: "This thrown weapon's range increases by 20/40 ft. for a Thrown Arms Master.",
        },
        changes: [
          DDBEnricherData.ChangeHelper.addChange("20", 20, "system.range.value"),
          DDBEnricherData.ChangeHelper.addChange("40", 20, "system.range.long"),
        ],
      },
    ];
  }

}
