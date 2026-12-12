import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";
import { specialActivation } from "../../data/ActivityShapes";

/**
 * The hit deals slashing and force damage. On a 20 the target makes the decapitation save, which
 * carries no damage; a target immune to the decapitation takes the extra force damage from the hit
 * instead, so that is its own special activity rather than part of every hit or the save.
 */
export default class FinalBlade extends _MonsterFeatureSupport {

  get extraSentence(): string {
    return this.sentences(this.text).find((sentence) => (/\btakes an extra \d+ \(\d+d\d+\) \w+ damage\b/i).test(sentence)) ?? "";
  }

  get extraParts(): I5eDamagePart[] {
    return this.damageTokens(this.extraSentence).map((token) => token.part);
  }

  override get keepParsedActivities(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const damageParts = this.extraParts;
    if (damageParts.length === 0) return [];
    return [
      this.extra("Immune Target Damage", "ddbFinalBladeX01", "damage", {
        generateDamage: true,
        damageParts,
        activationOverride: specialActivation("On a 20, a target immune to the decapitation takes this from the hit."),
      }),
    ];
  }

  override async cleanup(): Promise<void> {
    const extra = this.extraParts;
    if (extra.length === 0) return;
    const isExtra = (part: I5eDamagePart) => extra.some((e) => e.number === part.number && e.denomination === part.denomination);
    for (const activity of this.activities) {
      if (activity.type === "attack" && activity.damage) {
        activity.damage = { ...activity.damage, parts: (activity.damage.parts ?? []).filter((part) => !isExtra(part)) };
      } else if (activity.type === "save") {
        if (activity.damage) activity.damage = { ...activity.damage, parts: [] };
        if (activity.activation) activity.activation = { ...activity.activation, condition: "On a 20, against a target with at least one head that is not immune to the decapitation" };
      }
    }
  }

}
