import DDBEnricherData from "../data/DDBEnricherData";
import { itemHeal, itemProperty } from "./_ItemActivities";

/**
 * Tome of Dreams (The Griffon's Saddlebag: Book One): reading a story takes 10 minutes (Read a Story). The
 * next Long Rest after finishing one, roll 1d20 (the story's roll): 10 or lower deals you 2d4 Psychic
 * damage (Night Terrors), 11 or higher gives 2d4 Temporary Hit Points (Joyful Dreams). Both are Long Rest
 * activities, in place of DDB's 10-minute damage.
 */
export default class TomeOfDreams extends DDBEnricherData {

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Read a Story",
      activationType: "minute",
      activationValue: 10,
      activationCondition: "Finish a story; the next time you finish a Long Rest, roll this: 10 or lower is Night Terrors, 11 or higher Joyful Dreams. An unfinished story does nothing",
      overrideActivation: true,
      targetSelf: true,
      rangeSelf: true,
      noTemplate: true,
      removeDamageParts: true,
      noConsumeTargets: true,
      noeffect: true,
      data: {
        roll: { prompt: false, visible: true, formula: "1d20", name: "Dream" },
        duration: { value: "", units: "inst", special: "", override: true },
      } as Partial<I5eActivity>,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const longRest = { duration: { value: "", units: "inst", special: "", override: true } } as Partial<I5eActivity>;
    return [
      itemProperty("Night Terrors", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        activationType: "longRest",
        condition: "You finish a Long Rest after reading a story and rolled 10 or lower",
        damageParts: [DDBEnricherData.basicDamagePart({ number: 2, denomination: 4, types: ["psychic"] })],
        selfTarget: true,
        noeffect: true,
        data: longRest,
      }),
      itemHeal("Joyful Dreams", DDBEnricherData.basicDamagePart({ number: 2, denomination: 4, types: ["temphp"] }), {
        activationType: "longRest",
        condition: "You finish a Long Rest after reading a story and rolled 11 or higher",
        selfTarget: true,
        data: longRest,
      }),
    ];
  }

}
