import DDBEnricherData from "../data/DDBEnricherData";
import { activityDuration, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Elder Sequoia Scale Mail (The Griffon's Saddlebag: Book Two), for a druid: +1 AC (DDB's), and while
 * wearing it your Wild Shape can become an evergreen tree up to 40 feet tall: AC 20, hit points equal
 * to 5 times your druid level (by hand), vulnerability to fire, tremorsense 30 feet and a speed of 0.
 * Its actions only rustle its limbs, revert, or use Wild Shape again. The tree is no DDB creature, so
 * the form is an effect on you, spending a Wild Shape use.
 */
export default class ElderSequoiaScaleMail extends DDBEnricherData {

  static TREE = "Tree Form";

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: ElderSequoiaScaleMail.TREE,
      activationType: "action",
      activationCondition: "Use your Wild Shape (a bonus action under the 2024 rules) to become a tree 5 feet across and up to 40 feet tall, branches reaching 10 feet at least 5 feet up. The tree has hit points equal to 5 times your druid level (track them by hand); you can only use your actions to rustle your limbs, revert to your normal form, or use your Wild Shape again",
      overrideActivation: true,
      noConsumeTargets: true,
      additionalConsumptionTargets: [{ type: "itemUses", target: "feat:wild-shape", value: "1", scaling: { mode: "", formula: "" } }],
      rangeSelf: true,
      targetType: "self",
      data: {
        // Wild Shape's own duration
        duration: activityDuration({ units: "hour", value: "floor(@classes.druid.levels / 2)" }),
        target: targetPatch({
          type: "self",
          count: "",
          choice: false,
          special: "",
          template: templatePatch({ count: "", contiguous: false, type: "", size: "", units: "ft" }),
          override: true,
        }),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Elder Sequoia: Tree Form",
        activityMatch: ElderSequoiaScaleMail.TREE,
        changes: [
          helper.overrideChange("flat", 30, "system.attributes.ac.calc"),
          helper.overrideChange("20", 30, "system.attributes.ac.flat"),
          helper.unsignedAddChange("fire", 20, "system.traits.dv.value"),
          helper.upgradeChange("30", 20, "system.attributes.senses.ranges.tremorsense"),
          ...["walk", "burrow", "climb", "fly", "swim"].map((speed) => helper.overrideChange("0", 30, `system.attributes.movement.speeds.${speed}`)),
        ],
        options: {
          transfer: false,
          description: "You are an evergreen tree: AC 20, hit points equal to 5 times your druid level, vulnerability to fire damage, tremorsense out to 30 feet and a speed of 0. You keep your normal senses.",
        },
      },
    ];
  }

}
