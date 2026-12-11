import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature, itemProperty, itemUses } from "./_ItemActivities";
import { activityDuration, feetRange, instantDuration } from "../data/ActivityShapes";

/**
 * Life Turner (The Griffon's Saddlebag: Book Two): when a creature you can see within 120 feet dies,
 * your reaction spins the hourglass for an extra turn; at its end the creature returns to life with
 * hit points equal to your current total (a heal of `@attributes.hp.value`, read from you) and you
 * die. Once per year: a single use with no recovery period, restored by hand. Your body is then
 * protected for 3 hours (raise dead needs no material components, gentle repose): text.
 */
export default class LifeTurner extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Spin the Hourglass",
      activationType: "reaction",
      activationCondition: "A creature you can see within 120 feet dies: take an extra turn immediately, interrupting the current one. At the end of your turn it returns to life (Turn the Life) and you die",
      overrideActivation: true,
      addItemConsume: true,
      targetType: "creature",
      targetCount: 1,
      overrideTarget: true,
      noTemplate: true,
      overrideRange: true,
      rangeType: "ft",
      rangeValue: 120,
      data: {
        duration: instantDuration(),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const life = itemProperty("Turn the Life", DDBEnricherData.ACTIVITY_TYPES.HEAL, {
      condition: "At the end of your extra turn: the dead creature returns to life with hit points equal to your current total (up to its maximum) and can stand up if prone; you die",
      range: feetRange("120"),
      noeffect: true,
      data: { duration: instantDuration() },
    });
    return [
      {
        ...life,
        build: {
          ...life.build,
          generateHealing: true,
          healingPart: DDBEnricherData.basicDamagePart({ customFormula: "@attributes.hp.value", types: ["healing"] }),
        },
      },
      itemFeature("Protective Magic", {
        condition: "You die from using the hourglass: for 3 hours your body is under the gentle repose spell, and a spell whose sole effect is restoring you to life needs no material components",
        duration: activityDuration({ units: "hour", value: "3" }),
      }),
    ];
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "1");
  }

}
