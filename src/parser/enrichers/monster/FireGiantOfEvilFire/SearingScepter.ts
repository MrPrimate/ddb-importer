import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/**
 * The hit brands the target for 24 hours: it can't become invisible (a condition immunity, which
 * does not end an invisibility already running) and sheds dim light. The parser reads the light's
 * radius as an area to place, so the attack drops it; the light is a token change on the branded
 * creature.
 */
export default class SearingScepter extends _MonsterFeatureSupport {

  override get activity(): IDDBActivityData | null {
    return (/\bmagically branded\b/i).test(this.text) ? { noTemplate: true } : null;
  }

  override get effects(): IDDBEffectHint[] {
    if (!(/\bmagically branded\b/i).test(this.text)) return [];
    const C = _MonsterFeatureSupport.ChangeHelper;
    const dim = (/\bsheds dim light in a (\d+)-foot radius\b/i).exec(this.text)?.[1];
    return [
      {
        name: "Searing Scepter: Branded",
        activityTypesMatch: ["attack"],
        changes: (/\bcan't become invisible\b/i).test(this.text) ? [C.conditionImmunityChange("invisible")] : [],
        tokenChanges: dim ? [C.tokenChange("token.light.dim", "upgrade", dim)] : [],
        options: {
          durationSeconds: this.seconds(this.text) ?? 86400,
          description: "Branded: visible if it was invisible (end that by hand), can't become invisible, and sheds dim light. Removed by any spell that ends a curse.",
        },
      },
    ];
  }

}
