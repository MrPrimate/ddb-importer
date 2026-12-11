import DDBEnricherData from "../data/DDBEnricherData";
import { targetPatch } from "../data/ActivityShapes";

/**
 * A reaction when initiative is rolled: each willing target (one more per slot level above 1st)
 * is no longer surprised, or has advantage on that initiative roll (a native initiative roll mode;
 * DAE removes it after the roll).
 */
export default class Initiative extends DDBEnricherData {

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
        name: "Initiative: Jittering",
        daeSpecialDurations: ["isInitiative"],
        options: {
          durationSeconds: 6,
          description: "If you are surprised you no longer are, and take your turn on the first round as normal. If you are not surprised, you have advantage on the initiative roll that prompted this spell.",
        },
        changes: [
          DDBEnricherData.ChangeHelper.advantageInitiativeChange(),
        ],
      },
    ];
  }

}
