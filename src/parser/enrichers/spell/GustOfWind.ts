import DDBEnricherData from "../data/DDBEnricherData";
import { durationPatch } from "../data/ActivityShapes";

/**
 * Gust of Wind: a line save whose region runs the ongoing save each turn. Greater Mark of Storm's
 * enchantment (_GreaterMarkOf) adds its free Improved Storm cast to this spell with the same
 * region behaviour, so the behaviour is shared from here.
 */
export default class GustOfWind extends DDBEnricherData {

  static ZONE_SAVE_ID = "ddbGustWiZoneSa1";

  /** The line's region behaviour, running the Ongoing Save sibling activity. */
  static castBehaviors(is2014: boolean): I5eActivityBehavior[] {
    return [
      DDBEnricherData.BehaviorHelper.activity({
        events: [is2014 ? "tokenTurnStart" : "tokenTurnEnd"],
        activityId: GustOfWind.ZONE_SAVE_ID,
      }),
    ];
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      data: {
        behaviors: GustOfWind.castBehaviors(this.is2014),
        target: {
          override: true,
          template: {
            count: "",
            contiguous: false,
            type: "line",
            size: "60",
            width: "10",
            height: "",
            units: "ft",
          },
          affects: {
            count: "",
            type: "creature",
            choice: false,
            special: "",
          },
        },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        duplicate: true,
        id: GustOfWind.ZONE_SAVE_ID,
        overrides: {
          name: "Ongoing Save",
          activationType: "special",
          activationCondition: "Starts (2014) or ends (2024) its turn in the line",
          removeSpellSlotConsume: true,
          noConsumeTargets: true,
          noTemplate: true,
          data: {
            duration: durationPatch({ units: "inst", concentration: false, override: true }),
            range: {
              override: true,
              units: "spec",
            },
            target: {
              override: true,
            },
            behaviors: [],
          },
        },
      },
    ];
  }

}
