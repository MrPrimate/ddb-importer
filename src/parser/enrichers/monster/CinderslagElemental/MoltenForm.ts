import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";
import { activityActivation } from "../../data/ActivityShapes";

/**
 * A creature takes fire damage when the elemental first enters its space, whatever its save, and
 * again at the start of each of its turns while the save's restraint holds ("A creature that starts
 * its turn restrained in this way takes 5 (1d10) fire damage"). The parser rolls both on the entry
 * save, so the later burn moves to a start-of-turn activity of its own.
 */
export default class MoltenForm extends _MonsterFeatureSupport {

  get turnSentence(): string | null {
    return this.sentences(this.text).find((sentence) => (/^A creature that starts its turn restrained in this way takes \d+ \(\d+d\d+\)/i).test(sentence)) ?? null;
  }

  override get keepParsedActivities(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const sentence = this.turnSentence;
    if (!sentence) return [];
    const damageParts = this.damageTokens(sentence).map((token) => this.damage(token.formula, token.type, { recurring: true }));
    if (damageParts.length === 0) return [];
    return [
      this.extra("Restrained: Start of Turn", "ddbMoltenFormTrn", "damage", {
        generateDamage: true,
        damageParts,
        activationOverride: activityActivation({ type: "turnStart", condition: sentence }),
      }),
    ];
  }

  override async cleanup(): Promise<void> {
    const sentence = this.turnSentence;
    if (!sentence) return;
    const save = this.activities.find((activity) => activity.type === "save");
    const parts = save?.damage?.parts ?? [];
    if (!save?.damage || parts.length < 2) return;
    // the entry damage is the first roll; the later burn is the one the parser appended after it
    save.damage = { ...save.damage, parts: parts.slice(0, parts.length - this.damageTokens(sentence).length) };
  }

}
