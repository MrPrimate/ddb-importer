import _MonsterFeatureSupport from "./_MonsterFeatureSupport";
import { specialActivation } from "../../data/ActivityShapes";

/**
 * A hedge's Curl Up (Humblewood): "The witch curls up into a spiny ball. While curled up in this
 * way they cannot move, attack, or cast spells with somatic components, and their base armor class
 * becomes 19. Any creature that misses the witch with a melee attack while they are curled up takes
 * 2d4 points of piercing damage". The parser's utility curls the monster up with an effect giving
 * the base AC and Speed 0, and the quills are a damage roll the GM makes on a miss. Being knocked
 * prone when hit and uncurling are left to the table: the effect is deleted by hand.
 */
export default class CurlUp extends _MonsterFeatureSupport {

  get baseAC(): string | null {
    return (/\bbase armor class becomes (\d+)\b/i).exec(this.text)?.[1] ?? null;
  }

  /** "takes 2d4 points of piercing damage", and Arlowene's "takes 5 2d4 points" */
  get quills(): { formula: string; type: string } | null {
    const match = (/\bmisses [^.]*?\btakes (?:\d+ )?\(?(\d+d\d+)\)? (?:points of )?(\w+) damage\b/i).exec(this.text);
    return match ? { formula: match[1], type: match[2].toLowerCase() } : null;
  }

  override get activity(): IDDBActivityData | null {
    if (!this.baseAC) return null;
    return { targetSelf: true, noTemplate: true };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const quills = this.quills;
    if (!quills) return [];
    const melee = (/\bmisses [^.]*?\bwith a melee attack\b/i).test(this.text);
    return [
      this.extra("Quills", "ddbCurlUpQuill01", "damage", {
        generateDamage: true,
        damageParts: [this.damage(quills.formula, quills.type)],
        activationOverride: specialActivation(
          `A creature misses the curled up monster with ${melee ? "a melee" : "an"} attack`,
        ),
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const ac = this.baseAC;
    if (!ac) return [];
    const C = _MonsterFeatureSupport.ChangeHelper;
    return [
      {
        name: `${this.key}: Curled Up`,
        activityTypesMatch: ["utility"],
        changes: [
          // an AC formula, so a higher one the monster has (a shield) still counts
          C.acFormulaAddChange(ac, 50),
          ...((/\b(?:cannot|can't|can not) move\b/i).test(this.text) ? [C.movementMultiplierChange("0", 50)] : []),
        ],
        options: {
          transfer: false,
          durationSeconds: null,
          expiry: null,
          description: `<p>Delete this effect when the creature uncurls.</p><p>${this.text}</p>`,
        },
      },
    ];
  }

}
