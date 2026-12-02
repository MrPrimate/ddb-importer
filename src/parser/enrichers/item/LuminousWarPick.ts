import DDBEnricherData from "../data/DDBEnricherData";
import { dropCastFallback, finishOwnUseCasts, itemFeature, itemUses, ownUseCasts } from "./_ItemActivities";

/**
 * Luminous War Pick (Phandelver and Below: The Shattered Obelisk): a +1 war pick (DDB's). While
 * wielding it, cast daylight as a bonus action once per dawn, centered on a point on the pick. A
 * Cast Daylight utility spends the item's dawn use, kept spent across a re-import, when the spell is
 * not in the compendium.
 */
export default class LuminousWarPick extends DDBEnricherData {

  static FALLBACK = "Cast Daylight";

  static CASTS = [{
    spell: "Daylight",
    activation: { type: "bonus" as const, value: 1, condition: "While wielding the pick: the point you choose is on the war pick" },
  }];

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature(LuminousWarPick.FALLBACK, {
        activationType: "bonus",
        condition: "While wielding the pick: cast daylight, choosing a point on the war pick",
        charges: "1",
        duration: { value: "1", units: "hour" },
      }),
      ...ownUseCasts(this, LuminousWarPick.CASTS),
    ];
  }

  override async cleanup(): Promise<void> {
    finishOwnUseCasts(this, LuminousWarPick.CASTS);
    dropCastFallback(this, LuminousWarPick.CASTS[0].spell, LuminousWarPick.FALLBACK);
  }

  override get override(): IDDBOverrideData {
    return { ...itemUses(this, "1", [{ period: "dawn", type: "recoverAll", formula: "" }]), retainActivityUseSpent: true };
  }

}
