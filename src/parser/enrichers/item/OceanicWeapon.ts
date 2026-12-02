import DDBEnricherData from "../data/DDBEnricherData";
import { dropCastFallback, finishOwnUseCasts, itemFeature, itemUses, ownUseCasts } from "./_ItemActivities";

/**
 * Oceanic Weapon (Tal'Dorei Campaign Setting Reborn), every weapon record ("Oceanic Dagger"): +1 (DDB's),
 * no penalty on ranged weapon attacks underwater (by hand), a 30-foot swimming speed while holding it
 * in front of you with both hands (DDB's effect, always on), and water breathing as an action once per
 * dawn while holding it (its own use; the Cast Water Breathing utility spends the item's use, kept
 * spent across a re-import, when the spell is not in the compendium).
 */
export default class OceanicWeapon extends DDBEnricherData {

  static FALLBACK = "Cast Water Breathing";

  static CASTS = [{
    spell: "Water Breathing",
    activation: { type: "action" as const, value: 1, condition: "While holding the weapon" },
  }];

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature(OceanicWeapon.FALLBACK, {
        activationType: "action",
        condition: "While holding the weapon: cast water breathing",
        charges: "1",
        range: { value: "30", units: "ft" },
        duration: { value: "24", units: "hour" },
      }),
      ...ownUseCasts(this, OceanicWeapon.CASTS),
    ];
  }

  override async cleanup(): Promise<void> {
    finishOwnUseCasts(this, OceanicWeapon.CASTS);
    dropCastFallback(this, OceanicWeapon.CASTS[0].spell, OceanicWeapon.FALLBACK);
  }

  override get override(): IDDBOverrideData {
    return { ...itemUses(this, "1", [{ period: "dawn", type: "recoverAll", formula: "" }]), retainActivityUseSpent: true };
  }

}
