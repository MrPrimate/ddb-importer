import DDBEnricherData from "../../data/DDBEnricherData";
import { weaponRestrictions } from "../../data/ActivityShapes";

/**
 * Exceptional Training. 2014: an enchantment making the companion's attacks magical (the 2014
 * Ranger's Companion is a real creature, not a summon). 2024: the Force damage option is the beast's,
 * carried by Primal Companion's Beast Benefits enchantment, so this feature is its description.
 */
export default class ExceptionalTraining extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return this.is2014 ? DDBEnricherData.ACTIVITY_TYPES.ENCHANT : DDBEnricherData.ACTIVITY_TYPES.NONE;
  }

  override get override(): IDDBOverrideData | null {
    if (this.is2014) return null;
    return {
      descriptionSuffix: `
<section class="secret ddbSecret" id="secret-ddbExceptionalTraining">
<p><strong>Implementation Details</strong></p>
<p>The Force damage option is applied to your beast's Beast's Strike by the Beast Benefits enchantment on Primal Companion.</p>
</section>`,
    };
  }

  override get activity(): IDDBActivityData | null {
    if (!this.is2014) return null;
    return {
      type: DDBEnricherData.ACTIVITY_TYPES.ENCHANT,
      activationType: "special",
      noTemplate: true,
      targetType: "creature",
      data: {
        restrictions: weaponRestrictions({ allowMagical: true }),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    if (!this.is2014) return [];
    return [
      {
        type: "enchant",
        name: "Exceptional Training",
        magicalBonus: {
          makeMagical: true,
        },
      },
    ];
  }

}
