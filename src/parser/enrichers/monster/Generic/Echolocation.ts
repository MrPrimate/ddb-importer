import DDBEnricherData from "../../data/DDBEnricherData";
import _MonsterFeatureSupport from "./_MonsterFeatureSupport";

/**
 * Echolocation: "can't use its blindsight while deafened". As the SRD Bat, Giant Bat and Killer
 * Whale copies do it, a passive effect multiplies the blindsight range by `1 - @statuses.deafened`,
 * so it drops to 0 while the creature has the Deafened condition. A trait that grants the sense
 * itself (the Werebat's "has blindsight out to a range of 60 feet as long as it's not deafened")
 * raises the range first, since the stat block's senses leave it out; when its name limits it to a
 * form ("(Bat or Hybrid Form Only)") the effect ships disabled, to be enabled in that form. Other
 * wordings get nothing.
 */
export default class Echolocation extends _MonsterFeatureSupport {

  override get effects(): IDDBEffectHint[] {
    const text = this.text;
    const wording = /\bcan(?:'t|not) use (?:its|their) blindsight while (?:it is |they are |it has the |they have the )?deafened\b|\bblindsight\b[^.]*\bas long as it(?:'s| is) not deafened\b/i;
    if (!wording.test(text)) return [];
    const range = text.match(/\bhas blindsight (?:out )?(?:to a range of )?(\d+) (?:feet|ft)/i)?.[1];
    const form = this.name.match(/\(([^)]*\bForm) Only\)/i)?.[1];
    return [
      {
        name: this.name,
        options: {
          transfer: true,
          ...(form ? { disabled: true } : {}),
          description: form && range
            ? `Blindsight ${range} ft. while the creature is not Deafened. Enable this effect while it is in ${form}.`
            : "The creature can't use its Blindsight while it has the Deafened condition.",
        },
        changes: [
          ...(range ? [DDBEnricherData.ChangeHelper.upgradeChange(range, 10, "system.attributes.senses.ranges.blindsight")] : []),
          DDBEnricherData.ChangeHelper.multiplyChange("1 - @statuses.deafened", 20, "system.attributes.senses.ranges.blindsight"),
        ],
      },
    ];
  }

}
