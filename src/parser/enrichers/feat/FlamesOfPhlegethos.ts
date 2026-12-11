import DDBEnricherData from "../data/DDBEnricherData";
import { activityActivation, rangePatch, targetPatch } from "../data/ActivityShapes";

/**
 * Xanathar's Guide Flames of Phlegethos. Rerolling 1s on the fire damage dice of your spells can
 * only help, so with AC5e it is an always-on `r1` damage modifier, limited to the fire dice with
 * `addTo=types(fire)` so a spell's other damage types keep their rolls.
 * After casting a fire spell, Wreathe in Flames applies the light until the end of your next turn
 * (targetEnd skips the turn it is applied on); Flames Damage is the 1d4 fire for a creature within
 * 5 feet that hits you with a melee attack meanwhile.
 */
export default class FlamesOfPhlegethos extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Wreathe in Flames",
      activationType: "special",
      activationCondition: "You cast a spell that deals fire damage",
      targetType: "self",
      rangeSelf: true,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: { name: "Flames Damage", type: DDBEnricherData.ACTIVITY_TYPES.DAMAGE },
        build: {
          noeffect: true,
          generateDamage: true,
          damageParts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 4, type: "fire" })],
          generateActivation: true,
          activationOverride: activityActivation({
            type: "special",
            value: 1,
            condition: "While wreathed in flames, a creature within 5 feet of you hits you with a melee attack",
          }),
          generateRange: true,
          rangeOverride: rangePatch({ units: "ft", value: 5 }),
          generateTarget: true,
          targetOverride: targetPatch({ type: "creature", count: "1" }),
        },
      },
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Wreathed in Flames",
        activityMatch: "Wreathe in Flames",
        changes: [
          DDBEnricherData.ChangeHelper.upgradeChange("30", 20, "token.light.bright"),
          DDBEnricherData.ChangeHelper.upgradeChange("60", 20, "token.light.dim"),
          DDBEnricherData.ChangeHelper.overrideChange("#ff7a1a", 20, "token.light.color"),
          DDBEnricherData.ChangeHelper.overrideChange("0.4", 20, "token.light.alpha"),
          DDBEnricherData.ChangeHelper.overrideChange("torch", 20, "token.light.animation.type"),
        ],
        options: {
          durationSeconds: null,
          expiry: "targetEnd",
          description: "Flames wreathe you until the end of your next turn: bright light 30 ft, dim light 30 ft more. A creature within 5 feet that hits you with a melee attack takes 1d4 fire damage (Flames Damage).",
        },
      },
      {
        name: "Flames of Phlegethos: Fire Rerolls",
        ac5eOnly: true,
        options: {
          transfer: true,
          durationSeconds: null,
          expiry: null,
          description: "Reroll any 1 on the fire damage dice of a spell you cast.",
        },
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eChange(
            "modifier=r1; addTo=types(fire); isSpell && damageTypes.fire",
            20,
            "flags.automated-conditions-5e.damage.modifier",
          ),
        ],
      },
    ];
  }

}
