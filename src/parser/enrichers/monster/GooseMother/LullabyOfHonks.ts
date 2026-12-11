import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/**
 * Each creature of the Goose Mother's choice in the area saves (dnd5e's choice of targets in the
 * area). A failed save sends the creature into a magical slumber: unconscious for 8 hours, ended
 * early by damage (DAE's isDamaged with midi-qol, otherwise by hand) or a creature shaking it awake
 * (by hand).
 */
export default class LullabyOfHonks extends _MonsterFeatureSupport {

  get hours(): number | null {
    const hours = (/\bhas the unconscious condition for (\d+) hours\b/i).exec(this.text)?.[1];
    return hours ? Number(hours) : null;
  }

  override get activity(): IDDBActivityData | null {
    return (/\bEach creature of [\w\s’']+? choice within\b/i).test(this.text)
      ? { targetType: "creature", targetChoice: true }
      : null;
  }

  override get effects(): IDDBEffectHint[] {
    const hours = this.hours;
    if (!hours) return [];
    return [
      {
        name: "Magical Slumber",
        activityTypesMatch: ["save"],
        statuses: ["Unconscious"],
        daeSpecialDurations: ["isDamaged"],
        options: {
          expiry: null,
          durationSeconds: hours * 3600,
          description: `Unconscious for ${hours} hours. It ends early if the creature takes damage or another creature uses an action to shake it awake.`,
        },
      },
    ];
  }

}
