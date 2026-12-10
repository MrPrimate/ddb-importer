import DDBEnricherData from "../data/DDBEnricherData";
import { itemCheck, itemFeature } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Spell Form of Erasure (Where Evil Lives): an hour deciphers it, and an hour-long ritual (up to three
 * other spellcasters within 10 feet) ends in a DC 40 Intelligence (Arcana) check, with a bonus of the
 * combined levels of the spell slots the participants expend. The culmination destroys the sphere (a
 * spent trinket, so its use deletes it): roll the check first, then complete the ritual.
 */
export default class SpellFormOfErasure extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Complete the Ritual",
      activationType: "hour",
      activationValue: 1,
      activationCondition: "After the erasure check: the sphere is destroyed",
      overrideActivation: true,
      targetSelf: true,
      noTemplate: true,
      data: {
        duration: instantDuration(),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Decipher the Sphere", {
        activationType: "hour",
        condition: "An hour of study deciphers the formula",
      }),
      itemCheck("Erasure Check", {
        ability: "int",
        skill: "arc",
        dc: "40",
        self: true,
        activationType: "special",
        condition: "At the ritual's culmination, before completing it: add the combined level of the spell slots each participant expends (as a situational bonus). On a success choose an entity to erase; on a failure the GM chooses; failing by 10 or more erases and kills every participant",
      }),
    ];
  }

}
