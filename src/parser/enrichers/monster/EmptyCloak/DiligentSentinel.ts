import DDBEnricherData from "../../data/DDBEnricherData";

/**
 * Diligent Sentinel: Advantage on Wisdom (Perception) checks, a passive effect.
 */
export default class DiligentSentinel extends DDBEnricherData {

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Diligent Sentinel",
        options: { transfer: true },
        changes: [DDBEnricherData.ChangeHelper.advantageSkillChange("prc")],
      },
    ];
  }

}
