import DDBEnricherData from "../data/DDBEnricherData";
import { instantDuration, specialRange, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Leaden Manacles (Valda's Spire of Secrets: Player Pack 2): a bound creature trying to cast a spell
 * or take the Magic action makes a DC 20 check with its spellcasting ability; on a failure the spell
 * or action fails, its slot or use and action are wasted, and it takes 4d6 Fire. The parse made the
 * damage an action of the wearer's captor.
 */
export default class LeadenManacles extends DDBEnricherData {

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.DAMAGE;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Spell Backlash",
      activationType: "special",
      activationCondition: "When the bound creature tries to cast a spell or take the Magic action, it makes a DC 20 check with its spellcasting ability: on a failure the spell or action fails, the slot or use and the action, Bonus Action or Reaction are wasted, and it takes this damage",
      overrideActivation: true,
      noConsumeTargets: true,
      data: {
        range: specialRange("The creature bound by the manacles"),
        duration: instantDuration(),
        target: targetPatch({
          type: "creature",
          count: "1",
          choice: false,
          special: "",
          template: templatePatch({ count: "", contiguous: false, type: "", size: "", units: "ft" }),
          override: true,
        }),
      },
    };
  }

}
