import DDBEnricherData from "../../data/DDBEnricherData";
import { rangePatch } from "../../data/ActivityShapes";

export default class TaleOfHubris extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      targetType: "creature",
      activationType: "reaction",
      activationCondition: "A creature scores a critical hit against you or an ally within 60 ft",
      addItemConsume: true,
      itemConsumeTargetName: "Bardic Inspiration",
      data: {
        range: rangePatch({ units: "ft", value: "60" }),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Hubris",
        options: {
          durationSeconds: 60,
          description: "Weapon attacks against this creature score a critical hit on a roll of 18-20 (17-20 at bard level 14). Ends early if the target suffers a critical hit.",
        },
        midiChanges: [
          DDBEnricherData.ChangeHelper.overrideChange(
            `@classes.${this.classIdentifier("Bard")}.levels >= 14 ? 17 : 18`,
            20,
            "flags.midi-qol.grants.criticalThreshold",
          ),
        ],
      },
    ];
  }

}
