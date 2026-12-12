import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature } from "./_ItemActivities";
import { damagePatch, instantDuration } from "../data/ActivityShapes";

/**
 * Scissors of Shadow Snipping (The Wild Beyond the Witchlight): once per dawn (spent whether or not
 * it works), snip the shadow from a Humanoid you can see within 5 feet; an unwilling creature keeps
 * it on a DC 15 Charisma save. A shadowless creature is cursed (an effect until a curse-ending spell
 * or the shadow's destruction). Command Shadow moves the rooted shadow up to 30 feet as a bonus
 * action; released, it is a Fey shadow the DM runs.
 */
export default class ScissorsOfShadowSnipping extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Snip Shadow",
      activationCondition: "A Humanoid you can see; a willing creature can choose to fail. The use is spent either way",
      targetType: "creature",
      targetCount: 1,
      noTemplate: true,
      data: {
        duration: instantDuration(),
        damage: damagePatch({ onSave: "none" }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Command Shadow", {
        activationType: "bonus",
        condition: "The detached shadow, wherever it is in your sight, moves up to 30 feet along any solid or liquid surface",
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Shadowless",
        activityMatch: "Snip Shadow",
        options: {
          transfer: false,
          durationSeconds: null,
          expiry: null,
          description: "Your shadow has been snipped away and you are cursed, until a spell ends the curse or the shadow is reduced to 0 hit points.",
        },
      },
    ];
  }

}
