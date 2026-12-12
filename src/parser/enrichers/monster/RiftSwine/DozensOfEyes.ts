import DDBEnricherData from "../../data/DDBEnricherData";
import _SaveAdvantageVsCondition from "../Generic/_SaveAdvantageVsCondition";

/**
 * Dozens of Eyes: Advantage on saving throws against being blinded (AC5e) and on Wisdom
 * (Perception) checks that rely on sight, which the effect cannot limit to sight. The save clause
 * shares its "advantage on" with the checks, so the status is named here rather than read. Denying
 * attackers Pack Tactics and Sneak Attack is by hand.
 */
export default class DozensOfEyes extends _SaveAdvantageVsCondition {

  override get saveAdvantageStatuses(): string[] {
    return ["blinded"];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      ...super.effects,
      {
        name: "Dozens of Eyes: Perception",
        options: {
          transfer: true,
          description: "Advantage on Wisdom (Perception) checks. This cannot be restricted to checks that rely on sight.",
        },
        changes: [DDBEnricherData.ChangeHelper.advantageSkillChange("prc")],
      },
    ];
  }

}
