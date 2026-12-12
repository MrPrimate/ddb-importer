import Displacement from "../Generic/Displacement";

/**
 * Dazzling Illumination: Displacement's Disadvantage on attacks against the Gravekeeper, with the
 * trait's 60-foot bright light on the same effect, so disabling the effect while the trait is
 * disrupted turns both off.
 */
export default class DazzlingIllumination extends Displacement {

  override get effects(): IDDBEffectHint[] {
    const C = Displacement.ChangeHelper;
    return super.effects.map((effect) => ({
      ...effect,
      changes: [
        ...(effect.changes ?? []),
        C.overrideChange("#ffffff", 20, "token.light.color"),
        C.overrideChange("0.25", 20, "token.light.alpha"),
        C.upgradeChange("60", 10, "token.light.bright"),
        C.upgradeChange("60", 10, "token.light.dim"),
      ],
    }));
  }

}
