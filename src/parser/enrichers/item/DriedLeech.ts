import DDBEnricherData from "../data/DDBEnricherData";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Dried Leech (The Book of Many Things), the root and its ammunition records (the hint): on a hit with
 * a ranged attack it attaches, dealing 1d4 piercing at the start of each of the target's turns until
 * it has dealt 10 damage, the target dies, or a creature uses an action to detach it (then it dies).
 * The parse made an action damage roll; it is the turn-start bite, with an Attached effect to track,
 * and the ammunition's base damage (added to the hit by dnd5e) is cleared.
 */
export default class DriedLeech extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Leech Bite",
      activationType: "special",
      activationCondition: "At the start of each of the attached target's turns, until the leech has dealt 10 damage, the target dies or it is detached",
      noConsumeTargets: true,
      targetType: "creature",
      targetCount: 1,
      noTemplate: true,
      data: {
        range: { value: null, units: "spec", special: "The attached target", override: true },
        duration: instantDuration(),
      },
    };
  }

  /** DDB's 1d4 is the ammunition's base damage, which dnd5e adds to the hit; the leech only bites later. */
  override get override(): IDDBOverrideData {
    return {
      func: ({ enricher }) => {
        foundry.utils.setProperty(enricher.data, "system.damage.base", { number: null, denomination: null, bonus: "", types: [], custom: { enabled: false, formula: "" } });
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [{
      name: "Dried Leech: Attached",
      options: {
        transfer: false,
        durationSeconds: null,
        expiry: null,
        description: "A leech bites for [[/damage 1d4 piercing]] at the start of each of your turns. It falls off once it has dealt 10 damage; a creature can use its action to detach it.",
      },
    }];
  }

}
