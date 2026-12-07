import { ACTOR } from "../../../../config/dictionary/actor/actor";
import DDBEnricherData from "../../data/DDBEnricherData";
import _MonsterFeatureSupport from "./_MonsterFeatureSupport";

/**
 * Detect (legendary action): "The dragon makes a Wisdom (Perception) check". The activity is that
 * check on the monster itself, keeping the parser's legendary activation and cost; "or a Wisdom
 * (Insight) check" offers both skills. Any other wording keeps the parser's utility.
 */
export default class Detect extends _MonsterFeatureSupport {

  get skillCheck(): I5eActivityCheck | null {
    const sentence = this.text.match(/\bmakes? an? ([^.]*?\bcheck(?: or an? [^.]*?\bcheck)?)\b/i)?.[1];
    if (!sentence) return null;
    const groups = [...sentence.matchAll(/(Strength|Dexterity|Constitution|Intelligence|Wisdom|Charisma)\s*\(([^)]+)\)/gi)];
    const associated = groups
      .map((group) => ACTOR.skills.find((skill) => skill.label.toLowerCase() === group[2].trim().toLowerCase())?.name)
      .filter((skill): skill is T5eSkillKey => !!skill);
    if (associated.length === 0 || associated.length !== groups.length) return null;
    const abilities = new Set(groups.map((group) => group[1].slice(0, 3).toLowerCase()));
    return {
      ability: abilities.size === 1 ? [...abilities][0] : "",
      associated,
      dc: { calculation: "", formula: "" },
    } as I5eActivityCheck;
  }

  override get type(): IDDBActivityType | null {
    return this.skillCheck ? DDBEnricherData.ACTIVITY_TYPES.CHECK : null;
  }

  override get activity(): IDDBActivityData | null {
    const check = this.skillCheck;
    if (!check) return null;
    return {
      targetSelf: true,
      rangeSelf: true,
      noTemplate: true,
      data: { check },
    };
  }

}
