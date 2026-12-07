import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Shadow Weaver's Guise (The Griffon's Saddlebag: Book Two), a cloak for a spellcaster: an evocation
 * spell you cast that deals damage can deal necrotic damage instead (Shadow Weaving). Its curse, on
 * donning it: you won't remove it until targeted by remove curse, count as undead in dim light or
 * darkness, and can't cast light or dancing lights while wearing it, all by hand.
 */
export default class ShadowWeaversGuise extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Shadow Weaving",
      activationType: "special",
      activationCondition: "You cast an evocation spell that deals damage: change its damage type to necrotic for that casting. Curse: you are unwilling to remove the cloak until targeted by remove curse; while wearing it you count as undead in dim light or darkness, and you can't cast light or dancing lights",
    };
  }

}
