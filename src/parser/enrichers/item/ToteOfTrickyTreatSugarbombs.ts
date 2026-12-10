import DDBEnricherData from "../data/DDBEnricherData";
import { itemProperty, itemUses } from "./_ItemActivities";
import { activityDuration, instantDuration } from "../data/ActivityShapes";

/**
 * Tote of Tricky Treat Sugarbombs (The Griffon's Saddlebag: Book One): a bag of 5d8 + 10 candies, as
 * item uses at the roll's maximum of 50 (set the spent count to match the bag). Eating one is a Magic
 * action rolling 1d20 for its 1-minute effect (Eat a Candy, in place of DDB's save on a 10-foot radius):
 * a 1 calls for a DC 13 Constitution save or you spend your next action retching (Spoiled Candy). The
 * effects with mechanics are offered on the candy's card: light (10), singing (17), Darkvision (19) and
 * seeing the Invisible (20). The rest are flavour.
 */
export default class ToteOfTrickyTreatSugarbombs extends DDBEnricherData {

  static EAT = "Eat a Candy";

  static SPOILED = "Spoiled Candy";

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: ToteOfTrickyTreatSugarbombs.EAT,
      activationType: "action",
      activationCondition: "Eat a candy and roll on the table: on a 1 use Spoiled Candy; apply the effect rolled where it has one",
      overrideActivation: true,
      targetSelf: true,
      rangeSelf: true,
      noTemplate: true,
      overrideTarget: true,
      noConsumeTargets: false,
      addItemConsume: true,
      itemConsumeValue: "1",
      data: {
        roll: { prompt: false, visible: true, formula: "1d20", name: "Candy" },
        duration: activityDuration({ units: "minute", value: "1" }),
      } as Partial<I5eActivity>,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemProperty(ToteOfTrickyTreatSugarbombs.SPOILED, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        condition: "You roll a 1 on the candy table: on a failed save, spend your action on your next turn retching and reeling. Apply Retching only on a failure",
        save: { ability: ["con"], formula: "13" },
        selfTarget: true,
        data: { duration: instantDuration() },
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    const candy = (roll: number, title: string, description: string, extra: Partial<IDDBEffectHint> = {}): IDDBEffectHint => ({
      name: `Tricky Treat: ${title} (${roll})`,
      activityMatch: ToteOfTrickyTreatSugarbombs.EAT,
      options: { transfer: false, durationSeconds: 60, description },
      ...extra,
    });
    return [
      {
        name: "Tricky Treat: Retching",
        activityMatch: ToteOfTrickyTreatSugarbombs.SPOILED,
        options: {
          transfer: false,
          expiry: "targetEnd",
          description: "The candy has spoiled: you spend your action on your next turn retching and reeling.",
        },
      },
      candy(10, "Glowing", "Your skin turns orange, and light spills from your eyes and mouth: Bright Light in a 10-foot radius and Dim Light for an additional 10 feet.", {
        tokenChanges: [
          helper.upgradeChange(10, 20, "token.light.bright"),
          helper.upgradeChange(20, 20, "token.light.dim"),
        ],
      }),
      candy(17, "Golden Voice", "You add your Proficiency Bonus to Charisma (Performance) checks made to sing, or have Expertise in them if you are already proficient."),
      candy(19, "Darkvision", "You gain Darkvision with a range of 30 feet, or its range increases by 30 feet if you already have it.", {
        changes: [helper.addChange("30", 20, "system.attributes.senses.ranges.darkvision")],
      }),
      candy(20, "Spirit Sight", "You can magically sense if a creature is possessed, and you can see creatures that have the Invisible condition.", {
        tokenChanges: helper.detectionModeChanges("seeInvisibility", 1000),
      }),
    ];
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "50");
  }

}
