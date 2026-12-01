import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Psi Crystal (Icewind Dale: Rime of the Frostmaiden; one record per Intelligence band, and the
 * unmunched root): telepathy while attuned (DDB's effect, its range set by the band), and a purple
 * glow whose size follows the same band. The root names no band, so it gets no light.
 */
export default class PsiCrystal extends DDBEnricherData {

  static LIGHT: Record<string, { bright: number; dim: number }> = {
    "3-7": { bright: 0, dim: 5 },
    "8-11": { bright: 5, dim: 10 },
    "12-15": { bright: 10, dim: 20 },
    "16+": { bright: 15, dim: 30 },
  };

  get light(): { bright: number; dim: number } | null {
    const band = (/\(Int ([\d+-]+)\)/).exec(this.ddbParser?.originalName ?? this.name)?.[1];
    return band ? PsiCrystal.LIGHT[band] ?? null : null;
  }

  override get activity(): IDDBActivityData {
    return {
      noTemplate: true,
      targetSelf: true,
      rangeSelf: true,
    };
  }

  override get effects(): IDDBEffectHint[] {
    const light = this.light;
    if (!light) return [];
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Psi Crystal: Glow",
        options: {
          transfer: true,
          description: "The crystal glows with a purplish light while you are attuned to it.",
        },
        tokenChanges: [
          ...(light.bright > 0 ? [helper.upgradeChange(light.bright, 20, "token.light.bright")] : []),
          helper.upgradeChange(light.dim, 20, "token.light.dim"),
          // below a lit lantern or torch (20), so a carried light keeps its own color
          helper.overrideChange("#9b4dca", 10, "token.light.color"),
          helper.overrideChange("0.3", 10, "token.light.alpha"),
        ],
      },
    ];
  }

}
