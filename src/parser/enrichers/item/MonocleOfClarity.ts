import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature } from "./_ItemActivities";
import { activityDuration } from "../data/ActivityShapes";

const FILTER_CONDITION = "Expend 1 charge while wearing the monocle. It ends early if you take it off or change its filter: delete the previous filter's effect when you activate another";

/**
 * Monocle of Clarity (The Griffon's Saddlebag: Book One): 4 charges, 1d3 + 1 back at dawn (DDB's). A
 * charge and a Magic action activate one filter for up to 1 hour: understanding written languages
 * (Filter of Comprehend Languages), Darkvision 60 feet (Filter of Darkvision) or seeing Invisible
 * creatures and objects (Filter of See Invisibility). Applied effects replace DDB's always-on ones.
 */
export default class MonocleOfClarity extends DDBEnricherData {

  static FILTERS = ["Filter of Comprehend Languages", "Filter of Darkvision", "Filter of See Invisibility"];

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.NONE;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return MonocleOfClarity.FILTERS.map((name) => itemFeature(name, {
      activationType: "action",
      condition: FILTER_CONDITION,
      charges: "1",
      duration: activityDuration({ units: "hour", value: "1" }),
      effects: true,
    }));
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    const options = (description: string) => ({ transfer: false, durationSeconds: 3600, description });
    const [languages, darkvision, invisibility] = MonocleOfClarity.FILTERS;
    return [
      {
        name: `Monocle of Clarity: ${languages}`,
        activityMatch: languages,
        options: options("You understand any written language you see, as the written portion of the Comprehend Languages spell."),
      },
      {
        name: `Monocle of Clarity: ${darkvision}`,
        activityMatch: darkvision,
        changes: [helper.upgradeChange(60, 20, "system.attributes.senses.ranges.darkvision")],
        options: options("Darkvision with a range of 60 feet."),
      },
      {
        name: `Monocle of Clarity: ${invisibility}`,
        activityMatch: invisibility,
        tokenChanges: helper.detectionModeChanges("seeInvisibility", 5280),
        options: options("You see creatures and objects that have the Invisible condition as if they were visible."),
      },
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

}
