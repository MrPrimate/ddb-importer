import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";
import { specialActivation } from "../../data/ActivityShapes";

/**
 * A hit deals the crossbow's force damage, and the orthon picks one rider, each its own activity:
 * the riders' damage is theirs, not the hit's. Blindness's radiant damage lands on the bolt's target
 * alone before the save the area around it makes, so it is a single-target activity of its own;
 * Paralysis's lightning damage is taken whatever the save, which decides only the condition.
 * Blindness lasts until the end of the orthon's next turn, Entanglement's restraint 1 hour, and
 * Paralysis 1 minute with a save at the end of each turn.
 */
export default class BrassCrossbow extends _MonsterFeatureSupport {

  static LABELS = ["Acid", "Blindness", "Concussion", "Entanglement", "Paralysis", "Tracking"];

  option(label: string): string {
    return this.optionText(label, BrassCrossbow.LABELS) ?? "";
  }

  /** "Blindness. The target takes 5 (1d10) radiant damage. In addition, the target and each creature within 20 feet of it ..." */
  get blindnessDamage(): I5eDamagePart[] {
    const sentence = this.option("Blindness").match(/^The target takes \d+ \(\d+d\d+\) \w+ damage\./i)?.[0];
    return sentence && (/\bwithin \d+ feet of it\b/i).test(this.option("Blindness"))
      ? this.damageTokens(sentence).map((token) => token.part)
      : [];
  }

  override get activity(): IDDBActivityData {
    return { primaryOnly: true, removeDamageParts: true };
  }

  override get keepParsedActivities(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const damageParts = this.blindnessDamage;
    if (damageParts.length === 0) return [];
    return [
      this.extra("Blindness Damage", "ddbBrassBoltBlnd", "damage", {
        generateDamage: true,
        damageParts,
        activationOverride: specialActivation("The Blindness bolt hits"),
      }),
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    const effects: IDDBEffectHint[] = [];
    if ((/\bblinded until the end of the orthon's next turn\b/i).test(this.option("Blindness"))) {
      effects.push({ name: "Status: Blinded", statuses: ["Blinded"], activityMatch: "Blindness", options: { expiry: "sourceEnd" } });
    }
    const entangled = this.option("Entanglement");
    if ((/\brestrained\b/i).test(entangled)) {
      effects.push({
        name: "Entanglement: Restrained",
        statuses: ["Restrained"],
        activityMatch: "Entanglement",
        options: { durationSeconds: this.seconds(entangled), description: "Sticky webbing: an action and a successful Strength or Dexterity check against the DC ends it." },
      });
    }
    const paralysis = this.option("Paralysis");
    if ((/\bparalyzed\b/i).test(paralysis)) {
      effects.push({
        name: "Paralysis: Paralyzed",
        statuses: ["Paralyzed"],
        activityMatch: "Paralysis",
        options: { durationSeconds: this.seconds(paralysis), description: "Repeats the saving throw at the end of each of its turns, ending the effect on a success." },
      });
    }
    return effects;
  }

  override async cleanup(): Promise<void> {
    const blindness = this.activities.find((activity) => activity.type === "save" && activity.name === "Blindness");
    // the area's save carries no damage: the target's share is the Blindness Damage activity
    if (blindness?.damage && this.blindnessDamage.length > 0) blindness.damage = { ...blindness.damage, parts: [] };
    const paralysis = this.activities.find((activity) => activity.type === "save" && activity.name === "Paralysis");
    if (paralysis?.damage && (/^The target takes \d+ \(\d+d\d+\)/i).test(this.option("Paralysis"))) {
      paralysis.damage = { ...paralysis.damage, onSave: "full" };
    }
  }

}
