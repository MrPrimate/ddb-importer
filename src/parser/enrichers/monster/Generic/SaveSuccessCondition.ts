import { CONDITIONS } from "../../../../config/dictionary/actor/conditions";
import DDBDescriptions from "../../../lib/DDBDescriptions";
import _MonsterFeatureSupport from "./_MonsterFeatureSupport";

/**
 * A save whose success, not its failure, gives a condition: "must succeed on a DC 15 Constitution
 * saving throw or drop to 0 hit points. On a successful save, the creature is frightened until the
 * end of its next turn" (the 2014 demilich's Howl). The parser reads conditions from the failure
 * only, so the condition is added here, linked to apply on a success as well: the failure's own
 * outcome (dropping to 0 hit points) is the GM's, and a creature at 0 hit points loses nothing by
 * also being frightened. Nothing is added to a feature without such a sentence.
 */
export default class SaveSuccessCondition extends _MonsterFeatureSupport {

  get successCondition(): { sentence: string; label: string } | null {
    for (const sentence of this.sentences(this.text)) {
      const match = (/^On a successful save, (?:the|that|a) (?:creature|target) (?:is|becomes|has the) (\w+)\b/i).exec(sentence);
      const condition = match
        ? CONDITIONS.find((entry) => entry.ddbId !== null && entry.foundry === match[1].toLowerCase())
        : undefined;
      if (condition) return { sentence, label: condition.label };
    }
    return null;
  }

  override get effects(): IDDBEffectHint[] {
    const success = this.successCondition;
    if (!success) return [];
    const duration = DDBDescriptions.getDuration(success.sentence, false);
    return [
      {
        name: `${this.key}: ${success.label}`,
        statuses: [success.label] as IDDBEffectHint["statuses"],
        activityTypesMatch: ["save"],
        onSave: true,
        options: {
          transfer: false,
          durationSeconds: duration.seconds,
          expiry: duration.expiry,
          description: `<p>${success.sentence}</p>`,
        },
      },
    ];
  }

}
