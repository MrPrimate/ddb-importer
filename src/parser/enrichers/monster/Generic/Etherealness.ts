import _MonsterFeatureSupport from "./_MonsterFeatureSupport";

/**
 * Etherealness: the creature shifts to or from the Ethereal Plane. The utility applies dnd5e's
 * Ethereal status to the creature; deleting the effect brings it back. Wordings that cast the
 * spell or make a save keep the parser's activity alone.
 */
export default class Etherealness extends _MonsterFeatureSupport {

  get shifts(): boolean {
    if (this.parser.isSave || this.parser.isAttack) return false;
    return (/\benters the (?:[\w ()]+ )?Ethereal Plane\b|\(Ethereal Plane\)/i).test(this.text)
      && !(/\bcasts?\b/i).test(this.text);
  }

  override get type(): IDDBActivityType | null {
    return this.shifts ? "utility" : null;
  }

  override get activity(): IDDBActivityData | null {
    if (!this.shifts) return null;
    return {
      targetSelf: true,
      noTemplate: true,
    };
  }

  override get effects(): IDDBEffectHint[] {
    if (!this.shifts) return [];
    return [
      {
        name: "Ethereal",
        statuses: ["ethereal"],
        activityTypesMatch: ["utility"],
        options: {
          durationSeconds: null,
          description: "On the Ethereal Plane. Delete this effect when the creature returns.",
        },
      },
    ];
  }

}
