import DDBEnricherData from "../data/DDBEnricherData";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Automimicry Cape (Dr Dhrolin's Dictionary of Dinosaurs): as a Bonus Action you give yourself
 * Advantage on Intimidation checks until the end of your turn, against creatures with an
 * Intelligence of 5 or lower: an AC5e opt-in on Intimidation (a check often has no target to read
 * the Intelligence from), and without AC5e Advantage on every Intimidation check for the turn.
 */
export default class AutomimicryCape extends DDBEnricherData {

  static DISPLAY = "Bestial Display";

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: AutomimicryCape.DISPLAY,
      activationType: "bonus",
      activationCondition: "Hold up the cape's sides to show the image of a huge bestial head",
      overrideActivation: true,
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      data: {
        duration: activityDuration({ units: "turn" }),
      } as Partial<I5eActivity>,
    };
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    const options = {
      transfer: false,
      expiry: "turnEnd" as const,
      durationSeconds: null,
      description: "Advantage on Intimidation checks against creatures with an Intelligence score of 5 or lower until the end of your turn.",
    };
    return [
      {
        name: AutomimicryCape.DISPLAY,
        activityMatch: AutomimicryCape.DISPLAY,
        ac5eOnly: true,
        options,
        ac5eChanges: [
          helper.ac5eChange(`optin; skill.itm; name=${AutomimicryCape.DISPLAY}; description=Intimidating a creature with an Intelligence of 5 or lower`, 20, "flags.automated-conditions-5e.skill.advantage"),
        ],
      },
      {
        name: AutomimicryCape.DISPLAY,
        activityMatch: AutomimicryCape.DISPLAY,
        ac5eNever: true,
        options,
        changes: [helper.skillRollModeChange("itm", helper.ADVANTAGE)],
      },
    ];
  }

}
