import DDBEnricherData from "../../data/DDBEnricherData";

/**
 * Agonizing Gaze: a creature that fails the start-of-turn Charisma save "becomes vulnerable to all
 * damage types until the end of its next turn", so the effect ends at the end of the gazed
 * creature's next turn, not the turn it was applied in. Averting its eyes is by hand.
 */
export default class AgonizingGaze extends DDBEnricherData {

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Agonizing Gaze",
        options: { expiry: "targetEnd", description: "Vulnerable to all damage until the end of its next turn." },
        changes: [DDBEnricherData.ChangeHelper.damageVulnerabilityChange("ALL")],
      },
    ];
  }

}
