import DDBEnricherData from "../data/DDBEnricherData";
import { hitDieHealActivities } from "./_HitDiceSpell";
import { SELF_TARGET } from "./_SlotFreeActivity";
import { descriptionPatch } from "../data/ActivityShapes";

/**
 * The reaction spends one Hit Point Die (one more per slot level above 1st) with the slot and heals
 * the caster for the roll plus the spellcasting modifier: one activity per die size. dnd5e cannot
 * make the extra dice optional, so a higher slot always spends them; the card says how to cast with
 * fewer. Doubling the healing when the creature took damage from a Critical Hit is typed into the
 * roll.
 */
export default class DevilsDue extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.NONE;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return hitDieHealActivities({ name: "Absorb Essence", count: 1, bonus: "@mod", perLevel: true }).map((activity) => ({
      ...activity,
      build: {
        ...activity.build,
        generateTarget: true,
        targetOverride: SELF_TARGET,
      },
      overrides: {
        data: {
          description: descriptionPatch({ chatFlavor: "Double the Hit Points regained if the creature took damage from a Critical Hit. The extra dice for a higher slot are optional: with fewer dice left, untick the Hit Point Dice consumption, spend what you have by hand and roll only that many dice for the healing." }),
        },
      },
    }));
  }

}
