import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/**
 * The cloak turns its wearer invisible until the end of his next turn, ending early once he
 * attacks or casts a spell. Unlike the Invisibility spell this holds no concentration.
 */
export default class CloakOfShadows extends _MonsterFeatureSupport {

  get applies(): boolean {
    return (/\bbecomes invisible until the end of (?:his|her|its|their) next turn\b/i).test(this.text);
  }

  override get activity(): IDDBActivityData | null {
    if (!this.applies) return null;
    return { targetSelf: true, noTemplate: true };
  }

  override get effects(): IDDBEffectHint[] {
    if (!this.applies) return [];
    return [
      {
        name: "Cloak of Shadows: Invisible",
        statuses: ["Invisible"],
        daeSpecialDurations: ["1Attack", "1Spell"],
        options: { expiry: "sourceEnd", description: "Invisible until the end of the wearer's next turn, or until it attacks or casts a spell." },
      },
    ];
  }

}
