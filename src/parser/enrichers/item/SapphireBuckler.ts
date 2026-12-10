import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Sapphire Buckler (Fizban's Treasury of Dragons): resistance to psychic and thunder damage while
 * wielded (DDB's modifiers). When a creature within 5 feet damages you, your reaction deals it 2d6
 * thunder, as often as you have reactions (the parse spent the daily use on it). Locate Aberrations,
 * once per dawn (the item's use): an action, aberrations within 1 mile and their direction until
 * the end of your next turn.
 */
export default class SapphireBuckler extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.DAMAGE;
  }

  override get activity(): IDDBActivityData {
    return {
      type: DDBEnricherData.ACTIVITY_TYPES.DAMAGE,
      name: "Thunderous Retort",
      activationType: "reaction",
      activationCondition: "When you take damage from a creature within 5 feet of you",
      noConsumeTargets: true,
      targetType: "creature",
      targetCount: 1,
      noTemplate: true,
      data: {
        range: { value: "5", units: "ft", special: "", override: true },
        duration: instantDuration(),
        damage: {
          includeBase: false,
          parts: [DDBEnricherData.basicDamagePart({ number: 2, denomination: 6, types: ["thunder"] })],
        },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Locate Aberrations", {
        activationType: "action",
        condition: "If any Aberrations are within 1 mile, the shield hums and you know the direction of each",
        charges: "1",
        range: { value: "1", units: "mi" },
        duration: { value: "1", units: "round", special: "Until the end of your next turn" },
      }),
    ];
  }

}
