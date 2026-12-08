import _MonsterFeatureSupport from "./_MonsterFeatureSupport";

/**
 * Chameleon Skin and Chameleon Carapace: "advantage on Dexterity (Stealth) checks made to hide".
 * Most Stealth checks a monster makes are to hide, so the advantage applies to Stealth as a whole.
 * A trait is a standing effect; a carapace whose colour change is a bonus action (the Spelljammer
 * thri-kreen) applies the same effect through its own use.
 */
export default class HideAdvantage extends _MonsterFeatureSupport {

  get grantsHideAdvantage(): boolean {
    return (/\badvantage on Dexterity \(Stealth\) checks\b/i).test(this.text);
  }

  /** The parser places a bonus-action or action printing in its section; anything else is a trait. */
  get isUse(): boolean {
    return ["bonus", "action"].includes(this.parser.type ?? "");
  }

  override get type(): IDDBActivityType | null {
    return this.grantsHideAdvantage && this.isUse ? "utility" : null;
  }

  /** The carapace changes the thri-kreen's own colour, so the use applies to itself. */
  override get activity(): IDDBActivityData | null {
    if (!this.grantsHideAdvantage || !this.isUse) return null;
    return { targetSelf: true, noTemplate: true };
  }

  override get effects(): IDDBEffectHint[] {
    if (!this.grantsHideAdvantage) return [];
    const C = _MonsterFeatureSupport.ChangeHelper;
    return [
      {
        name: this.key,
        ...(this.isUse ? { activityTypesMatch: ["utility"] } : {}),
        changes: [C.advantageSkillChange("ste")],
        options: {
          transfer: !this.isUse,
          durationSeconds: null,
          expiry: null,
          description: `<p>${this.text}</p>`,
        },
      },
    ];
  }

}
