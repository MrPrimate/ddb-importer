import DDBEnricherData from "../data/DDBEnricherData";

/**
 * A Ring of the Jarlpact (Northlands Worldbook). Each has 3 charges (1d3 at dawn, as DDB parses
 * them) and the Jarlpact Benefit: Advantage on Strength checks and saves while an ally within 120
 * feet is attuned to and wearing another Jarlpact ring, a disabled effect to enable while that holds.
 * The benefit doesn't stack across several rings worn by one character.
 */
export default abstract class JarlpactRing extends DDBEnricherData {

  /** the ring's own effects besides the Jarlpact Benefit */
  get ringEffects(): IDDBEffectHint[] {
    return [];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      ...this.ringEffects,
      {
        name: "Jarlpact Benefit",
        changes: [helper.advantageAbilityCheckChange("str"), helper.advantageAbilitySaveChange("str")],
        options: {
          transfer: true,
          disabled: true,
          durationSeconds: null,
          expiry: null,
          description: "Advantage on Strength checks and Strength saving throws while an ally within 120 feet is attuned to and wearing another Ring of the Jarlpact. Enable this effect while that is so; it doesn't apply twice for several rings you wear.",
        },
      },
    ];
  }

}
