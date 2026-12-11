import DDBEnricherData from "../data/DDBEnricherData";
import { itemCheck, itemFeature } from "./_ItemActivities";
import { activityRoll, instantDuration, selfRange } from "../data/ActivityShapes";

/**
 * Telescopic Transporter (The Book of Many Things): after an hour calibrating it, a DC 17 Intelligence
 * (Arcana) check teleports you and up to eight willing creatures touching it to where it points; on a
 * failure the DM rolls a d6 on the Telescope Travel Mishaps table (Mishap), where a 3 explodes it for
 * 8d6 necrotic to each creature within 60 feet (the parsed damage, Overload).
 */
export default class TelescopicTransporter extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Overload",
      activationType: "special",
      activationCondition: "Mishap 3: the telescope explodes; a Humanoid who survives is reincarnated",
      noConsumeTargets: true,
      data: {
        range: selfRange(),
        duration: instantDuration(),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemCheck("Calibrate and Travel", {
        ability: "int",
        skill: "arc",
        dc: "17",
        activationType: "hour",
        self: true,
        condition: "After an hour calibrating it: you and up to eight willing creatures touching it travel to where it points; on a failure, roll the Mishap",
      }),
      itemFeature("Mishap", {
        condition: "After a failed check: the DM rolls on the Telescope Travel Mishaps table",
        roll: activityRoll({ formula: "1d6", name: "Mishap" }),
      }),
    ];
  }

}
