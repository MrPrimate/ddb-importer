import DDBEnricherData from "../../data/DDBEnricherData";

/**
 * Diligent Tracker: Advantage on Wisdom (Perception) and Wisdom (Survival) checks that rely on scent
 * or are made to find a creature, a disabled transfer effect to switch on for those checks.
 */
export default class DiligentTracker extends DDBEnricherData {

  override get effects(): IDDBEffectHint[] {
    const C = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Diligent Tracker",
        options: {
          transfer: true,
          disabled: true,
          description: "Enable for checks that rely on scent or are made to find a creature: Advantage on Wisdom (Perception) and Wisdom (Survival) checks.",
        },
        changes: [C.advantageSkillChange("prc"), C.advantageSkillChange("sur")],
      },
    ];
  }

}
