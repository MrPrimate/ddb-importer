import DDBEnricherData from "../data/DDBEnricherData";
import { itemUses } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Punch Card (Obojima: Tales from the Tall Grass): a hole is punched in the card each time the creature
 * carrying it is hit by an attack; the tenth hole reduces that attack's damage to 0 and the card's
 * magic fades. A found card already has 1d6 punches. The card's ten holes are its uses, and Punch
 * spends one when you are hit; a found card's punches are marked spent by hand.
 */
export default class PunchCard extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Punch",
      activationType: "special",
      activationCondition: "When you are hit by an attack while carrying the card; the tenth hole reduces that attack's damage to 0 and the card's magic fades. A newly found card already has 1d6 holes: mark them spent",
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      addItemConsume: true,
      itemConsumeValue: "1",
      data: {
        duration: instantDuration(),
      } as Partial<I5eActivity>,
    };
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "10");
  }

}
