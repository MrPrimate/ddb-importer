import DDBEnricherData from "../../data/DDBEnricherData";

/**
 * Spectral Vision: the truesight is on the stat block; Advantage on Wisdom (Perception) checks that
 * rely on sight is a passive effect, as Keen Sight.
 */
export default class SpectralVision extends DDBEnricherData {

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: this.name,
        options: {
          transfer: true,
          description: "Advantage on Wisdom (Perception) checks. This cannot be restricted to checks that rely on sight.",
        },
        changes: [
          DDBEnricherData.ChangeHelper.advantageSkillChange("prc"),
        ],
      },
    ];
  }

}
