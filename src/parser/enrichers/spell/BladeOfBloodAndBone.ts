import DDBEnricherData from "../data/DDBEnricherData";
import { slotLevels } from "./_SelfEnchantSpell";
import { slotFreeActivity } from "./_SlotFreeActivity";
import { rangePatch } from "../data/ActivityShapes";

/**
 * The cast lowers the caster's hit point maximum for the day: by 3, plus the slot level for a 2nd
 * level or higher slot, so each slot level has its own effect and the cast applies the one for the
 * level it was cast at. Drawing and sheathing the blade are bonus actions left to the player; the
 * blade's attack is a slot-free activity whose damage adds 1d6 for every two slot levels above 2nd.
 */
export default class BladeOfBloodAndBone extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      targetType: "self",
      overrideTarget: true,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Blade Attack",
        type: DDBEnricherData.ACTIVITY_TYPES.ATTACK,
        activation: { type: "action", value: 1, condition: "While the blade is drawn" },
        build: {
          generateAttack: true,
          generateDamage: true,
          noeffect: true,
          generateRange: true,
          rangeOverride: rangePatch({ units: "ft", value: "5", special: "" }),
          damageParts: [
            DDBEnricherData.basicDamagePart({
              customFormula: "(1 + floor(max(@item.level - 2, 0) / 2))d6",
              type: "slashing",
              scalingMode: "none",
              scalingNumber: null,
            }),
          ],
        },
      }),
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return slotLevels(1).map(({ level, effectIdLevel }) => {
      const reduction = level === 1 ? 3 : 3 + level;
      return {
        name: `Blade of Blood and Bone (Hit Point Maximum -${reduction})`,
        activityMatch: "Cast",
        options: {
          description: `Your hit point maximum is reduced by ${reduction} until the spell ends.`,
        },
        changes: [
          DDBEnricherData.ChangeHelper.signedAddChange(`-${reduction}`, 20, "system.attributes.hp.tempmax"),
        ],
        data: {
          flags: {
            ddbimporter: {
              effectIdLevel,
            },
          },
        },
      };
    });
  }

}
