import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";
import { rangePatch } from "../../data/ActivityShapes";

/**
 * The weird burns a creature the first time it enters that creature's space on a turn, and the
 * creature then burns at the start of each of its turns until the fire is doused. The parser reads
 * both as start-of-turn damage, so the first is given the entry as its trigger.
 */
export default class FormOfFireAndWater extends _MonsterFeatureSupport {

  get entrySentence(): string | null {
    return (/\bThe first time the weird enters another creature['’]s space on a turn\b/i).exec(this.text)?.[0] ?? null;
  }

  override get activity(): IDDBActivityData | null {
    const trigger = this.entrySentence;
    if (!trigger) return null;
    return {
      // the parser's Ongoing Damage activity keeps the start-of-turn burn
      primaryOnly: true,
      name: "Enter Space",
      activationType: "special",
      activationCondition: trigger,
      overrideActivation: true,
      targetType: "creature",
      targetCount: "1",
      noTemplate: true,
      data: { range: rangePatch({ units: "touch", value: null, override: true }) },
    };
  }

}
