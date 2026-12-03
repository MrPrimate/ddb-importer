import DDBEnricherData from "../data/DDBEnricherData";
import { objectFormTransform } from "./_ItemActivities";

/**
 * Sniper's Bracelet (Arcana Unleashed: Deadfall), the root and its bow, crossbow and firearm
 * records: a Magic action turns the weapon into a bracelet, which can't attack, or back, as a
 * self-targeted Transform enchant ("(Bracelet)", an improvised weapon). Without ammunition in weapon
 * form it makes one magic piece per ranged attack, which vanishes after the attack: dnd5e attacks
 * without ammunition when none is chosen, so that is text.
 */
export default class SnipersBracelet extends DDBEnricherData {

  get transform(): ReturnType<typeof objectFormTransform> {
    return objectFormTransform({ form: "Bracelet", condition: "While touching the weapon" });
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
