import DDBEnricherData from "../../data/DDBEnricherData";

/**
 * "Lohezet ignores a creature's resistance to poison damage": a standing rule on every roll it
 * makes. The shared Ignore Damage Resistance reader scopes a clause with no "damage dealt by" to the
 * carrying feature's own rolls, which this trait has none of.
 */
export default class ToxicMastery extends DDBEnricherData {

  override get effects(): IDDBEffectHint[] {
    const text = this.ddbParser?.strippedHtml ?? "";
    if (!(/\bignores? [^.]*\bresistance\b/i).test(text)) return [];
    const types = DDBEnricherData.allDamageTypes().filter((type) => new RegExp(`\\b${type}\\b`, "i").test(text));
    if (types.length === 0) return [];
    return DDBEnricherData.ignoreDamageReductionEffect(this.name, types, { immunity: false });
  }

}
