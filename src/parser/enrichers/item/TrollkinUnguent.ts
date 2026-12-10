import DDBEnricherData from "../data/DDBEnricherData";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Trollkin Unguent (Northlands Worldbook): an oil applied over 10 minutes to a Medium or smaller
 * creature (one more vial per size above Medium), giving Resistance to Fire for 1 hour. If the
 * creature then takes Fire damage it is wreathed in ghostly flames for 10 minutes (Ablaze), shedding
 * Dim Light in a 15-foot radius, and its melee weapon attacks deal an extra 1d6 Necrotic; then the
 * oil's effects end. The parse made the application a necrotic damage roll. The vial is destroyed
 * by Apply, so both effects are on Apply's card, which dnd5e keeps applicable; apply Ablaze from it
 * when the oiled creature takes Fire damage.
 */
export default class TrollkinUnguent extends DDBEnricherData {

  static APPLY = "Apply";

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: TrollkinUnguent.APPLY,
      activationType: "minute",
      activationValue: 10,
      activationCondition: "Oil a Medium or smaller creature (one more vial per size above Medium). If it later takes Fire damage, apply Ablaze from this card",
      overrideActivation: true,
      targetType: "creature",
      targetCount: "1",
      overrideTarget: true,
      noTemplate: true,
      data: {
        damage: { includeBase: false, parts: [] },
        range: { value: null, units: "touch", special: "", override: true },
        duration: activityDuration({ units: "hour", value: "1" }),
      } as Partial<I5eActivity>,
    };
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Trollkin Unguent",
        activityMatch: TrollkinUnguent.APPLY,
        changes: [helper.damageResistanceChange("fire")],
        options: { transfer: false, durationSeconds: 3600, description: "Resistance to Fire damage for 1 hour. If you take Fire damage you become Ablaze (apply it from the unguent's card)." },
      },
      {
        name: "Trollkin Unguent: Ablaze",
        activityMatch: TrollkinUnguent.APPLY,
        changes: [helper.ruleBonusChange("damage", "1d6[necrotic]", { conditions: helper.MELEE_WEAPON_ATTACK_FILTER })],
        tokenChanges: [
          helper.upgradeChange("15", 20, "token.light.dim"),
          helper.overrideChange("#4cff6a", 20, "token.light.color"),
          helper.overrideChange("0.25", 20, "token.light.alpha"),
        ],
        options: {
          transfer: false,
          durationSeconds: 600,
          description: "Wreathed in ghostly green flames that shed Dim Light in a 15-foot radius; your melee weapon attacks deal an extra 1d6 Necrotic damage. When the flames die out after 10 minutes, the oil's effects end: delete the Fire Resistance too.",
        },
      },
    ];
  }

}
