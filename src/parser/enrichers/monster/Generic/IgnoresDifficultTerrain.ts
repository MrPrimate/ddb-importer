import DDBEnricherData from "../../data/DDBEnricherData";
import _MonsterFeatureSupport from "./_MonsterFeatureSupport";

/**
 * A trait whose first sentence says the creature "ignores difficult terrain" (Freedom of Movement,
 * Unhindered), "ignores nonmagical difficult terrain", that its "movement is unaffected by
 * Difficult Terrain", that it "is unaffected by difficult terrain" (Unfettered Steps) or that it
 * "doesn't need to expend extra movement to move through Difficult Terrain" (Rolling Mass) is a
 * transfer effect on dnd5e's ignored terrain set. A condition in that sentence ("While in contact
 * with water, ...") or a named terrain kind ("difficult terrain created by dirt or sand") keeps it
 * text, as does the "magical effects can't reduce its speed" protection, which an always-on
 * immunity would overstate.
 */
export default class IgnoresDifficultTerrain extends _MonsterFeatureSupport {

  get ignored(): "all" | "nonmagical" | null {
    const sentence = this.text.split(/(?<=[.!?])\s+/)[0] ?? "";
    const match = (/^(?:The |the )?[\w' -]+? (?:ignores|(?:movement )?is unaffected by|doesn['’]t need to (?:expend|spend) extra movement to move through) (non-?magical )?difficult terrain(?=[,.]|$| and\b)/i).exec(sentence);
    // a condition anywhere in the sentence ("While in contact with water, ...", "..., but only in
    // water") narrows it
    if (!match || (/\b(?:while|if|when|unless|only|except)\b/i).test(sentence)) return null;
    return match[1] ? "nonmagical" : "all";
  }

  override get effects(): IDDBEffectHint[] {
    const ignored = this.ignored;
    if (!ignored) return [];
    return [
      {
        name: this.name.split("(")[0].trim(),
        options: {
          transfer: true,
          description: ignored === "all"
            ? "Difficult Terrain costs no extra movement."
            : "Nonmagical Difficult Terrain costs no extra movement.",
        },
        changes: [
          DDBEnricherData.ChangeHelper.unsignedAddChange(ignored, 20, "system.attributes.movement.ignoredDifficultTerrain"),
        ],
      },
    ];
  }

}
