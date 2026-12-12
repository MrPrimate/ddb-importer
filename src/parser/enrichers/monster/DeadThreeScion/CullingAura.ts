import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";
import { targetPatch } from "../../data/ActivityShapes";

/**
 * "Constitution Saving Throw: DC 20, each Bloodied creature in a 30-foot Emanation originating from
 * the scion at the end of the scion's turn": the save is rolled at the end of every scion turn, so
 * it takes a turnEnd activation. Only Bloodied creatures are targeted, which is picked by hand.
 */
export default class CullingAura extends _MonsterFeatureSupport {

  get endOfTurn(): boolean {
    return (/\beach Bloodied creature in a \d+-foot Emanation originating from [\w' -]+? at the end of [\w' -]+?['’]s turn\b/i).test(this.text);
  }

  override get activity(): IDDBActivityData | null {
    if (!this.endOfTurn) return null;
    return {
      activationType: "turnEnd",
      activationCondition: "At the end of the scion's turn. Target each Bloodied creature in the emanation.",
      data: {
        target: targetPatch({ type: "creature" }),
      },
    };
  }

}
