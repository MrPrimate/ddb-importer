import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Ruby Weave Gem (Fizban's Treasury of Dragons): a spellcasting focus with 3 charges back at dawn
 * (DDB's uses). When you cast a spell, up to 3 charges ignore its costly material components, up to
 * 500 gp per charge (a scaling spend). At the end of a long rest you learn a spell of a level you can
 * cast from any spell list until the next long rest (add it by hand).
 */
export default class RubyWeaveGem extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Ignore Material Cost",
      activationType: "special",
      activationCondition: "When you cast a spell while holding the gem: each charge covers up to 500 gp of costly material components",
      addItemConsume: true,
      addScalingMode: "amount",
      addScalingFormula: "1",
      addConsumptionScalingMax: "3",
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      data: {
        duration: instantDuration(),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Learn a Spell", {
        activationType: "longRest",
        condition: "Choose a spell of a level you can cast from any spell list; you know it and can cast it with your slots until the end of your next long rest (add it by hand)",
      }),
    ];
  }

}
