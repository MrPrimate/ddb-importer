import DDBEnricherData from "../data/DDBEnricherData";
import { targetPatch } from "../data/ActivityShapes";

/**
 * Each willing target (one more per slot level above 1st) gains a swimming speed equal to its
 * walking speed. The doubling duration of higher slots is text.
 */
export default class Flipperform extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      data: {
        target: targetPatch({ type: "willing", count: "@item.level", choice: false, special: "", override: true }),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Flipperform",
        options: {
          description: "You have webbed fingers and a swimming speed equal to your walking speed.",
        },
        // the target's walking speed: DAE's legacy application mode would fill @ from the caster
        data: { flags: { dae: { applicationMode: "dnd5e" } } },
        changes: [
          DDBEnricherData.ChangeHelper.upgradeChange("@attributes.movement.speeds.walk", 5, "system.attributes.movement.speeds.swim"),
        ],
      },
    ];
  }

}
