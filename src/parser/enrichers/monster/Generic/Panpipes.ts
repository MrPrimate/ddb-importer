import _MonsterFeatureSupport from "./_MonsterFeatureSupport";
import { rangePatch } from "../../data/ActivityShapes";

/**
 * The 2014 satyr variant's Panpipes: one Wisdom save against the tune the satyr picks, a charming
 * melody (Charmed), a frightening strain (Frightened) or a gentle lullaby (Unconscious), each for 1
 * minute. Each tune is its own copy of the save carrying its condition, as Fey Melody's songs are,
 * aimed at every listener in a radius around the satyr (the parser reads "Any creature within 60
 * feet" as one creature at range). The repeated save and the 24 hour immunity are left in the
 * descriptions.
 */
export default class Panpipes extends _MonsterFeatureSupport {

  static TUNES = [
    { label: "Charming Melody", id: "", statuses: ["Charmed"] },
    { label: "Frightening Strain", id: "ddbPanpipesFrigh", statuses: ["Frightened"] },
    { label: "Gentle Lullaby", id: "ddbPanpipesLulla", statuses: ["Unconscious"] },
  ];

  static REPEAT = "The creature repeats the saving throw at the end of each of its turns, ending the effect on a success. A creature that succeeds on a save, or whose effect ends, is immune to these panpipes for 24 hours.";

  /** Each tune's own words, when the text describes all three and a save. */
  get tunes(): { label: string; id: string; statuses: string[]; text: string }[] {
    if (!this.save()) return [];
    const labels = Panpipes.TUNES.map((tune) => tune.label);
    const tunes = Panpipes.TUNES.map((tune) => ({ ...tune, text: this.optionText(tune.label, labels) ?? "" }));
    return tunes.every((tune) => tune.text !== "") ? tunes : [];
  }

  override get clearAutoEffects(): boolean {
    return this.tunes.length > 0;
  }

  static LISTENERS = "Creatures that can hear the pipes; not other satyrs or creatures that can't be charmed, whichever tune is played";

  /**
   * "Any creature within 60 feet of the satyr": a radius around the satyr, with no target cap. Who
   * may be affected is left to the GM, as the target note.
   */
  get area(): { target: I5eActivityTarget; range: I5eActivityRange } | null {
    const size = (/\bAny creature within (\d+) feet of\b/i).exec(this.text)?.[1];
    if (!size) return null;
    const target = _MonsterFeatureSupport.targetWith({ type: "creature", count: "" }, { type: "radius", size });
    if (target.affects) target.affects.special = Panpipes.LISTENERS;
    return { target, range: rangePatch({ units: "self", value: null }) };
  }

  override get activity(): IDDBActivityData | null {
    if (this.tunes.length === 0) return null;
    const area = this.area;
    return { name: Panpipes.TUNES[0].label, ...(area ? { data: area } : {}) };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return this.tunes.slice(1).map((tune) => ({
      duplicate: true,
      id: tune.id,
      overrides: { name: tune.label, ...(this.area ? { data: this.area } : {}) },
    }));
  }

  override get effects(): IDDBEffectHint[] {
    return this.tunes.map((tune) => ({
      name: tune.label,
      statuses: tune.statuses,
      activityMatch: tune.label,
      // the lullaby ends when the sleeper takes damage
      ...(tune.statuses.includes("Unconscious") ? { daeSpecialDurations: ["isDamaged" as const] } : {}),
      options: {
        expiry: null,
        durationSeconds: this.seconds(tune.text),
        description: `<p>${tune.text}</p><p>${Panpipes.REPEAT}</p>`,
      },
    }));
  }

}
