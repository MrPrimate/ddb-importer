import DDBEnricherData from "../data/DDBEnricherData";
import {
  castFallbacks, dropCastFallbacks, itemActivityId, itemCast, itemFeature, setItemCastUses, shippedItemSpellNames,
} from "./_ItemActivities";

/**
 * The Luminous Codex (Tales from the Shadows), attuned by a wizard:
 * - Radiant Illumination: light and daylight at will.
 * - Radiant Blast, once per short or long rest: one spell's damage becomes radiant, every damage part
 *   (AC5e's type override takes only the first roll without `addTo=all`), never a healing roll,
 *   which AC5e runs through the same hook; later rolls from the same casting are converted by hand.
 *   Radiant Blast's
 *   own use, which the AC5e opt-in spends on a spell's damage roll (an imported transfer effect has
 *   no origin, so it names the activity by the item identifier and the activity's fixed id).
 * - Radiant Resilience: radiant immunity (DDB's modifier); no sunlight penalties.
 * The parsed short-rest pool is the text's, now on Radiant Blast.
 */
export default class TheLuminousCodex extends DDBEnricherData {

  static BLAST = "Radiant Blast";
  static CASTS = ["Light", "Daylight"];

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const shipped = shippedItemSpellNames(this);
    return [
      itemFeature(TheLuminousCodex.BLAST, {
        period: "sr",
        condition: "When you cast a spell, change the type of its damage to radiant; later damage from the same casting (a wall's or an aura's) is radiant too, converted by hand",
      }),
      ...castFallbacks(TheLuminousCodex.CASTS.map((spell) => ({ spell }))),
      ...TheLuminousCodex.CASTS.filter((spell) => !shipped.includes(spell)).map((spell) => itemCast(spell)),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const uses = `Item.${DDBEnricherData.ChangeHelper.SELF_IDENTIFIER}.Activity.${itemActivityId(TheLuminousCodex.BLAST)}`;
    return [
      {
        name: "The Luminous Codex: Radiant Blast",
        ac5eOnly: true,
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eChange(
            `override=radiant; addTo=all; usesCount=${uses}; optin; name=Radiant Blast; description=Change this spell's damage to radiant; isSpell && !isHeal`,
            20,
            "flags.automated-conditions-5e.damage.typeOverride",
          ),
        ],
        options: {
          transfer: true,
          description: "Once per short or long rest, you can change the damage type of a spell you cast to radiant, spending Radiant Blast's use. Later damage rolls from the same casting are radiant too: change their type by hand.",
        },
      },
    ];
  }

  override async cleanup(): Promise<void> {
    setItemCastUses(this.data, { unlimited: TheLuminousCodex.CASTS });
    dropCastFallbacks(this, TheLuminousCodex.CASTS);
  }

  override get override(): IDDBOverrideData {
    return {
      retainActivityUseSpent: true,
      uses: { spent: 0, max: "", recovery: [] },
    };
  }

}
