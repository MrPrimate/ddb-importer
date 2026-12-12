import DDBEnricherData from "../data/DDBEnricherData";
import { permanentDuration, weaponRestrictions } from "../data/ActivityShapes";

/**
 * Talon Gloves (Monsters of Drakkenheim): a Climb Speed equal to your Speed (DDB's), and your
 * Unarmed Strikes deal an extra 1d6 Piercing damage on a hit, as an enchantment on the Unarmed
 * Strike while you wear them.
 */
export default class TalonGloves extends DDBEnricherData {

  static TALONS = "Talons";

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.ENCHANT;
  }

  override get activity(): IDDBActivityData {
    return {
      name: TalonGloves.TALONS,
      activationType: "special",
      activationCondition: "Enchant your Unarmed Strike while you wear the gloves",
      overrideActivation: true,
      removeDamageParts: true,
      noConsumeTargets: true,
      data: {
        duration: permanentDuration(),
        restrictions: weaponRestrictions({ allowMagical: true }),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        type: "enchant",
        name: "Talon Gloves",
        activityMatch: TalonGloves.TALONS,
        changes: [
          DDBEnricherData.ChangeHelper.overrideChange("{} (Talon Gloves)", 20, "name"),
          DDBEnricherData.ChangeHelper.unsignedAddChange(
            JSON.stringify({ number: 1, denomination: 6, bonus: "", types: ["piercing"] }),
            20,
            "activities[attack].damage.parts",
          ),
        ],
        options: {
          durationSeconds: null,
          expiry: null,
          description: "While you wear the Talon Gloves, your Unarmed Strikes deal an extra 1d6 Piercing damage on a hit.",
        },
      },
    ];
  }

}
