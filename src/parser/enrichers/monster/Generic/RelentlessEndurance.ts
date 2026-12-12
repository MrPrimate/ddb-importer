import _MonsterFeatureSupport from "./_MonsterFeatureSupport";
import { limitedUses } from "../../data/ActivityShapes";

/**
 * A monster's Relentless Endurance (orc and half-orc NPCs): "When reduced to 0 hit points, she drops
 * to 1 hit point instead (but can't do this again until she finishes a long rest)". As the species
 * trait does, dropping to 1 hit point is a 1 hit point heal on the monster, used when it is reduced
 * to 0, once per long rest. A version that asks for a save first (the reautomata's, DC 5 plus the
 * damage taken) is left to the parser.
 */
export default class RelentlessEndurance extends _MonsterFeatureSupport {

  get dropsToOne(): boolean {
    return (/\bdrops? to 1 hit point\b/i).test(this.text) && !(/\bsaving throw\b/i).test(this.text);
  }

  override get type(): IDDBActivityType | null {
    return this.dropsToOne ? "heal" : null;
  }

  override get activity(): IDDBActivityData | null {
    if (!this.dropsToOne) return null;
    return {
      activationType: "special",
      activationCondition: "When reduced to 0 hit points but not killed outright",
      targetSelf: true,
      noTemplate: true,
      addItemConsume: true,
      data: {
        healing: _MonsterFeatureSupport.basicDamagePart({ customFormula: "1", types: ["healing"] }),
      },
    };
  }

  override get override(): IDDBOverrideData | null {
    if (!this.dropsToOne) return null;
    // "(Recharges after a Long Rest)" in the name already gives the use
    if (!(/\buntil (?:it|he|she|they) finish(?:es)? a long rest\b/i).test(this.text)) return null;
    return {
      uses: limitedUses({ max: "1", period: "lr" }),
    };
  }

}
