import DDBEnricherData from "../../data/DDBEnricherData";
import { activityActivation, specialRange } from "../../data/ActivityShapes";

/**
 * Off the Chain (Dog & Hound, level 17). The benefits are the hound's, so the Reaction targets the
 * hound: Temporary Hit Points of five times the Pugilist level and, for a minute, 15 feet more
 * Speed. DDB's "Restore off the Chain" action spends 3 Moxie Points to restore the use.
 */
export default class OffTheChain extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.HEAL;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Off the Chain",
      activationType: "reaction",
      activationCondition: "Your hound becomes Bloodied, or takes damage while Bloodied",
      targetType: "creature",
      targetCount: 1,
      noTemplate: true,
      addItemConsume: true,
      data: {
        range: specialRange("Your hound"),
        healing: DDBEnricherData.basicDamagePart({
          customFormula: `5 * @classes.${this.classIdentifier("Pugilist")}.levels`,
          types: ["temphp"],
        }),
      },
    };
  }

  // DDB ships the restore as its own action, which the feature drops with the other default
  // activities, so it is rebuilt here: restore the use, spend 3 Moxie Points
  get restoreActivity(): IDDBAdditionalActivity {
    return {
      init: {
        name: "Restore Off the Chain",
        type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
      },
      build: {
        generateActivation: true,
        generateConsumption: false,
        activationOverride: activityActivation({ type: "none" }),
        noeffect: true,
      },
      overrides: {
        noTemplate: true,
        data: {
          consumption: {
            targets: [
              { type: "itemUses", target: "", value: "-1", scaling: { mode: "", formula: "" } },
              { type: "itemUses", target: "moxie", value: "3", scaling: { mode: "", formula: "" } },
            ],
          },
        },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [this.restoreActivity];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Off the Chain",
        activityMatch: "Off the Chain",
        options: {
          durationSeconds: 60,
          description: "The hound's Speed increases by 15 feet, and it can be commanded to Bite without a Bonus Action.",
        },
        changes: [
          DDBEnricherData.ChangeHelper.movementBonusChange(15),
        ],
      },
    ];
  }

}
