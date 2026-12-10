import DDBEnricherData from "../data/DDBEnricherData";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Goggles of Tracking (Northlands Worldbook), 3 charges (1d3 at dawn): for 1 hour you see tracks
 * obscured by weather in the last week and have Advantage on ability checks to track creatures,
 * applied as Wisdom (Survival) Advantage (an AC5e opt-in, as not every Survival check tracks).
 */
export default class GogglesOfTracking extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Track",
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      data: { duration: activityDuration({ units: "hour", value: "1" }) } as Partial<I5eActivity>,
    };
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    const description = "For 1 hour, you can see tracks obscured by natural phenomena such as rain, snow or blowing sand in the last week, and you have Advantage on ability checks to track creatures.";
    return [
      {
        name: "Goggles of Tracking",
        ac5eOnly: true,
        ac5eChanges: [
          helper.ac5eChange("optin; skill.sur; name=Goggles of Tracking; description=An ability check to track a creature", 20, "flags.automated-conditions-5e.skill.advantage"),
        ],
        options: { transfer: false, durationSeconds: 3600, description },
      },
      {
        name: "Goggles of Tracking",
        ac5eNever: true,
        changes: [helper.advantageSkillChange("sur")],
        options: { transfer: false, durationSeconds: 3600, description },
      },
    ];
  }

}
