import DamageAura from "../Generic/DamageAura";

/**
 * Blistering Radiance: "The malakbel sheds searing, bright light in a 30-foot radius and dim light
 * for an additional 30 feet. At the start of each of the malakbel's turns, each creature in the
 * bright light ... takes 11 (2d10) radiant damage": the shared damage aura over the bright radius,
 * with the light on a transfer effect of its own. Dispelling overlapping darkness is by hand.
 */
export default class BlisteringRadiance extends DamageAura {

  get light(): { bright: string; dim: string } | null {
    const match = (/\bsheds searing, bright light in a (\d+)-foot radius and dim light for an additional (\d+) feet\b/i).exec(this.text);
    return match ? { bright: match[1], dim: `${Number(match[1]) + Number(match[2])}` } : null;
  }

  override get aura(): { radius: string; edge: string; parts: I5eDamagePart[] } | null {
    const light = this.light;
    const turn = this.sentences(this.text).find((sentence) => (/^At the start of each of [^,]+ turns\b/i).test(sentence));
    if (!light || !turn) return null;
    const parts = this.damageTokens(turn).map((token) => token.part);
    return parts.length > 0 ? { radius: light.bright, edge: "start", parts } : null;
  }

  override get effects(): IDDBEffectHint[] {
    const light = this.light;
    if (!light) return super.effects;
    const C = DamageAura.ChangeHelper;
    return [
      ...super.effects,
      {
        name: "Blistering Radiance",
        options: { transfer: true },
        changes: [
          C.overrideChange("#ffffff", 20, "token.light.color"),
          C.overrideChange("0.25", 20, "token.light.alpha"),
          C.upgradeChange(light.bright, 10, "token.light.bright"),
          C.upgradeChange(light.dim, 10, "token.light.dim"),
        ],
      },
    ];
  }

}
