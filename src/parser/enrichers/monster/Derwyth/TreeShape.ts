import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/**
 * "remain in that form for 24 hours ... While in this form, her Armor Class is 16, she has the
 * incapacitated condition, and she can't move or speak": a self effect for the form's length that
 * sets the AC, gives Incapacitated and stops movement. Ending it early and the 1 minute it takes are
 * by hand.
 */
export default class TreeShape extends _MonsterFeatureSupport {

  get armorClass(): string | null {
    return (/\bWhile in this form, (?:her|his|its|their) Armor Class is (\d+)\b/i).exec(this.text)?.[1] ?? null;
  }

  get hours(): number | null {
    const hours = (/\bremain in that form for (\d+) hours\b/i).exec(this.text)?.[1];
    return hours ? Number(hours) : null;
  }

  override get activity(): IDDBActivityData | null {
    if (!this.armorClass) return null;
    return { targetSelf: true, noTemplate: true };
  }

  override get effects(): IDDBEffectHint[] {
    const armorClass = this.armorClass;
    if (!armorClass) return [];
    const C = _MonsterFeatureSupport.ChangeHelper;
    const incapacitated = (/\bhas the incapacitated condition\b/i).test(this.text);
    const immobile = (/\bcan't move\b/i).test(this.text);
    const hours = this.hours;
    return [
      {
        name: "Tree Shape",
        activityTypesMatch: ["utility"],
        statuses: incapacitated ? ["Incapacitated"] : [],
        changes: [
          C.acOverrideChange(armorClass),
          ...(immobile ? [C.movementMultiplierChange("0")] : []),
        ],
        options: {
          expiry: null,
          durationSeconds: hours ? hours * 3600 : null,
          description: `A tree: Armor Class ${armorClass}${incapacitated ? ", Incapacitated" : ""}${immobile ? ", unable to move or speak" : ""}, until the form ends.`,
        },
      },
    ];
  }

}
