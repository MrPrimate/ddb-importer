import DDBEnricherData from "../data/DDBEnricherData";
import { dropCastFallback, finishOwnUseCasts, itemFeature, itemUses, ownUseCasts } from "./_ItemActivities";

/**
 * Magician's Judge (Tal'Dorei Campaign Setting Reborn): a greatsword that casts dispel magic once per
 * dawn (its own use): on the target of a hit as part of the attack, or as an action on a target of
 * your choice; a check it calls for uses +3 or your spellcasting modifier, whichever is higher. A
 * Dispel Magic utility spends the item's dawn use instead (kept spent across a re-import) when the
 * spell is not in the compendium.
 */
export default class MagiciansJudge extends DDBEnricherData {

  static FALLBACK = "Judge's Dispel";

  static CASTS = [{
    spell: "Dispel Magic",
    activation: {
      type: "action" as const,
      value: 1,
      condition: "Or as part of an attack that hits, against its target; a check uses +3 or your spellcasting ability modifier, whichever is higher",
    },
  }];

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature(MagiciansJudge.FALLBACK, {
        activationType: "action",
        condition: "Cast dispel magic: as an action, or against the target of a hit as part of the attack; a check uses +3 or your spellcasting ability modifier, whichever is higher",
        charges: "1",
        range: { value: "120", units: "ft" },
        targetCreature: true,
      }),
      ...ownUseCasts(this, MagiciansJudge.CASTS),
    ];
  }

  override async cleanup(): Promise<void> {
    finishOwnUseCasts(this, MagiciansJudge.CASTS);
    dropCastFallback(this, MagiciansJudge.CASTS[0].spell, MagiciansJudge.FALLBACK);
  }

  override get override(): IDDBOverrideData {
    return { ...itemUses(this, "1", [{ period: "dawn", type: "recoverAll", formula: "" }]), retainActivityUseSpent: true };
  }

}
