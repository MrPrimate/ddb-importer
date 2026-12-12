import DDBEnricherData from "../../data/DDBEnricherData";
import { castSpellPatch, durationPatch, rangePatch } from "../../data/ActivityShapes";

/**
 * The 2024 invocation grants the highest number on False Life's dice (2d4 + 4), so it is a flat
 * 12 Temporary Hit Points rather than a cast of the compendium spell, which would roll.
 */
export default class FiendishVigor extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return this.is2014
      ? DDBEnricherData.ACTIVITY_TYPES.CAST
      : DDBEnricherData.ACTIVITY_TYPES.HEAL;
  }

  override get activity(): IDDBActivityData {
    if (this.is2014) {
      return {
        addSpellUuid: "False Life",
        addItemConsume: false,
        data: {
          spell: castSpellPatch({ spellbook: true }),
        },
      };
    }
    return {
      name: "Cast False Life",
      activationType: "action",
      targetType: "self",
      noConsumeTargets: true,
      data: {
        range: rangePatch({ units: "self", value: null, override: true }),
        duration: durationPatch({ units: "hour", value: "1", override: true }),
        healing: DDBEnricherData.basicDamagePart({ customFormula: "12", type: "temphp" }),
      },
    };
  }
}
