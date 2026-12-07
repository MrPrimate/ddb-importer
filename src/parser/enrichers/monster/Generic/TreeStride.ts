import _MonsterFeatureSupport from "./_MonsterFeatureSupport";

/**
 * Tree Stride moves the creature between two trees or plants. The 2024 bonus action's "a second
 * Large or bigger tree that is within 60 feet of the previous tree" measures the hop, not an area,
 * so its utility targets the creature itself with no template. The 2014 "step magically into one
 * living tree" wording builds no activity and stays that way.
 */
export default class TreeStride extends _MonsterFeatureSupport {

  override get activity(): IDDBActivityData | null {
    // the activity map is still empty when this is read, so the teleport wording is the guard
    if (!(/\bteleports?\b/i).test(this.text)) return null;
    return {
      targetSelf: true,
      noTemplate: true,
    };
  }

}
