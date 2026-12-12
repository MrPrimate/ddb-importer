import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";
import { creatureTarget, specialRange } from "../../data/ActivityShapes";

/**
 * Enchanted Cage: the Wisdom save is for one non-derro that touches the cage or hits it with a
 * melee weapon attack while within 5 feet of it, so it is a special activation for that creature,
 * with no area around the savant. The parser gave the Frightened the hour the cage takes to
 * disintegrate in sunlight; it lasts until the end of the creature's next turn. The cage's own AC,
 * hit points and immunities, and the savant's immunity while it stands, are by hand.
 */
export default class EnchantedCage extends _MonsterFeatureSupport {

  get isCageTouch(): boolean {
    return (/\btouches the cage or hits it with a melee weapon attack\b/i).test(this.text);
  }

  override get clearAutoEffects(): boolean {
    return this.isCageTouch;
  }

  override get effects(): IDDBEffectHint[] {
    if (!this.isCageTouch || !(/\bbe frightened until the end of its next turn\b/i).test(this.text)) return [];
    return [{ name: "Frightened", statuses: ["Frightened"], activityTypesMatch: ["save"], options: { expiry: "targetEnd" } }];
  }

  override get activity(): IDDBActivityData | null {
    if (!this.isCageTouch) return null;
    return {
      noTemplate: true,
      activationType: "special",
      activationCondition: "A non-derro touches the cage or hits it with a melee weapon attack while within 5 feet of it",
      data: {
        target: creatureTarget("1"),
        range: specialRange("The creature touching or striking the cage"),
      },
    };
  }

}
