import DDBEnricherData from "../data/DDBEnricherData";
import { objectFormTransform } from "./_ItemActivities";

/**
 * The Arcana Unleashed: Deadfall Trick Weapon, the root and one record per melee weapon ("Trick
 * Dagger"): a Magic action turns the weapon into a mundane object the DM picks (a comb, a spoon),
 * which can't be used to make attacks, or back, as a self-targeted Transform enchant ("(Mundane
 * Item)", an improvised weapon). Not the weapon-to-weapon trick weapons (`_TrickWeapon.ts`).
 */
export default class TrickWeaponDisguise extends DDBEnricherData {

  get transform(): ReturnType<typeof objectFormTransform> {
    return objectFormTransform({ form: "Mundane Item", condition: "While touching the weapon: the DM picks the item" });
  }

  // DDB types the family root as ammunition, which the weapon-only enchant could never apply to
  get isWeapon(): boolean {
    return this.data.type === "weapon";
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return this.isWeapon ? [this.transform.activity] : [];
  }

  override get effects(): IDDBEffectHint[] {
    return this.isWeapon ? [this.transform.effect] : [];
  }

}
