import DDBEnricherData from "../data/DDBEnricherData";
import { damagePatch, descriptionPatch } from "../data/ActivityShapes";

/**
 * The caster takes 1d20 necrotic and the target regains hit points equal to the damage the caster
 * took after any reductions (temporary hit points absorb damage but it is still taken). One damage
 * roll covers both: the card's flavour says to apply it to the caster first and to heal the target
 * by the damage actually taken, since a separate heal could not reuse the roll.
 */
export default class Gift extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.DAMAGE;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Gift",
      data: {
        description: descriptionPatch({
          chatFlavor: "Apply this to yourself as damage, then heal the target by the damage you actually took after resistance and other reductions, counting any absorbed by temporary hit points.",
        }),
        damage: damagePatch({
          parts: [
            DDBEnricherData.basicDamagePart({ number: 1, denomination: 20, type: "necrotic", scalingMode: "none", scalingNumber: null }),
          ],
        }),
      },
    };
  }

}
