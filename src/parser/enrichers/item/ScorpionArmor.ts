import DDBEnricherData from "../data/DDBEnricherData";
import { activitySave, damagePatch, instantDuration, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Scorpion Armor (Tomb of Annihilation): cursed plate. Donning or doffing it calls for a DC 15
 * Constitution save against 100 (10d10 + 45) poison damage, half on a success, which the text parse
 * leaves without its damage; it is usable before attunement. DDB's modifiers give the initiative
 * bonus (gated on not being incapacitated), and its record no Stealth Disadvantage; the extreme
 * heat saves are by hand.
 */
export default class ScorpionArmor extends DDBEnricherData {

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Curse",
      activationType: "special",
      activationCondition: "Whenever you don or doff the armor; only a wish spell removes the curse",
      overrideActivation: true,
      noConsumeTargets: true,
      noTemplate: true,
      targetType: "self",
      rangeSelf: true,
      removeDamageParts: true,
      damageParts: [
        DDBEnricherData.basicDamagePart({ number: 10, denomination: 10, bonus: "45", types: ["poison"] }),
      ],
      // the first donning, which the curse punishes, comes before attunement
      requireMagic: false,
      data: {
        save: activitySave({ ability: ["con"], dc: "15" }),
        damage: damagePatch({ onSave: "half" }),
        duration: instantDuration(),
        target: targetPatch({
          type: "self",
          count: "",
          choice: false,
          special: "",
          template: templatePatch({ count: "", contiguous: false, type: "", size: "", units: "ft" }),
          override: true,
        }),
      },
    };
  }

}
