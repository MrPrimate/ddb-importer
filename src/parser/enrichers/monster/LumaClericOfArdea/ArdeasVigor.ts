import _MonsterTemporaryHP from "../Generic/_MonsterTemporaryHP";
import { targetPatch } from "../../data/ActivityShapes";

/**
 * Ardea's Vigor: the cleric and up to 3 allies within 30 feet "gain 5 (2d4) temporary hit points"
 * (the plural "gain", which the shared temporary hit point wording does not read), then 5 more at
 * the start of each of their turns for one minute, rolled from a second activity. Tracking who is
 * under the effect is by hand.
 */
export default class ArdeasVigor extends _MonsterTemporaryHP {

  override get healing(): I5eDamagePart | null {
    const m = this.text.match(/\bgain (\d+)(?:\s*\((\d+d\d+(?:\s*[+-]\s*\d+)?)\))? temporary hit points\b/i);
    return m ? this.damage(m[2] ?? m[1], "temphp") : null;
  }

  /** "gains 5 temporary hit points at the start of each of their turns" */
  get renewal(): string | null {
    return this.text.match(/\bgains (\d+) temporary hit points at the start of each of their turns\b/i)?.[1] ?? null;
  }

  override get activity(): IDDBActivityData | null {
    const activity = super.activity;
    if (!activity) return null;
    return {
      ...activity,
      data: {
        ...activity.data,
        target: targetPatch({ type: "creature", count: "4" }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const renewal = this.renewal;
    if (!this.healing || !renewal) return [];
    return [
      this.extra("Renewed Vigor", "ddbArdeaVigor001", "heal", {
        generateHealing: true,
        healingPart: this.damage(renewal, "temphp"),
        activationOverride: {
          type: "special",
          value: null,
          condition: "At the start of each affected creature's turn, for 1 minute",
        },
      }),
    ];
  }

}
