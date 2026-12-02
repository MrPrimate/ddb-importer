import _MonsterTemporaryHP from "./_MonsterTemporaryHP";

/**
 * A War Cry granting temporary hit points. Besides the shared "gains N (XdY) Temporary Hit Points"
 * wording, some third-party stat blocks give the dice straight after the creatures ("granting itself
 * and all allied creatures within 60 feet of it 1d8 + 4 temporary hit points", The Warlord Class's
 * Chieftain).
 */
export default class WarCry extends _MonsterTemporaryHP {

  override get healing(): I5eDamagePart | null {
    const parsed = super.healing;
    if (parsed) return parsed;
    const m = this.text.match(/granting [^.]*? (\d+d\d+(?:\s*[+-]\s*\d+)?) temporary hit points/i);
    return m ? this.damage(m[1], "temphp") : null;
  }

  override get effects(): IDDBEffectHint[] {
    if (!this.healing || !(/Advantage on attack rolls until the start of/i).test(this.text)) return [];
    return [
      {
        name: "War Cry: Benefit",
        changes: [_MonsterTemporaryHP.ChangeHelper.ruleAdvantageChange("attack")],
        activityMatch: "Temporary Hit Points",
        options: { expiry: "sourceStart", description: this.text },
      },
    ];
  }
}
