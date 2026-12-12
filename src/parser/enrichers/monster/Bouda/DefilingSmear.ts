import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";
import { specialActivation, specialRange, targetPatch } from "../../data/ActivityShapes";

/**
 * Defiling Smear: the smear itself is the bonus action's Dexterity save; the Constitution save
 * against being poisoned comes when a creature other than a bouda or hyena starts its turn within
 * 30 feet of the smeared target, so that save is a special activation for that one creature, with no
 * area around the bouda (the stench is centred on the smeared target). The 24 hour immunity after a
 * success or after the poisoning ends, and the smear's 7 days, are by hand.
 */
export default class DefilingSmear extends _MonsterFeatureSupport {

  // the parser's 30 ft radius sat on the bouda; the smear's Dexterity save has no area to lose
  override get activity(): IDDBActivityData {
    return { noTemplate: true };
  }

  override async cleanup(): Promise<void> {
    await super.cleanup();
    for (const activity of this.activities) {
      if (activity.type !== "save" || ![...(activity.save?.ability ?? [])].includes("con")) continue;
      foundry.utils.setProperty(activity, "target.affects", targetPatch({ type: "creature", count: "1" }).affects);
      activity.range = specialRange("Within 30 feet of the smeared target");
      activity.activation = specialActivation("A creature other than a bouda or hyena starts its turn within 30 feet of the smeared target");
    }
  }

}
