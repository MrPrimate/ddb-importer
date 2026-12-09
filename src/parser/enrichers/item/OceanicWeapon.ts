import DDBEnricherData from "../data/DDBEnricherData";
import { finishOwnUseCasts, itemUses } from "./_ItemActivities";

/**
 * Oceanic Weapon (Tal'Dorei Campaign Setting Reborn), every weapon record ("Oceanic Dagger"): +1 (DDB's),
 * no penalty on ranged weapon attacks underwater (by hand), a 30-foot swimming speed while holding it
 * in front of you with both hands (DDB's effect, always on), and water breathing as an action once per
 * dawn while holding it (its own use, on DDB's item spell or the one read from the description).
 */
export default class OceanicWeapon extends DDBEnricherData {

  static CASTS = [{
    spell: "Water Breathing",
    activation: { type: "action" as const, value: 1, condition: "While holding the weapon" },
  }];

  override async cleanup(): Promise<void> {
    finishOwnUseCasts(this, OceanicWeapon.CASTS);
  }

  override get override(): IDDBOverrideData {
    return { ...itemUses(this, "1", [{ period: "dawn", type: "recoverAll", formula: "" }]), retainActivityUseSpent: true };
  }
}
