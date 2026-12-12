import DDBEnricherData from "../data/DDBEnricherData";
import { damagePatch, instantDuration } from "../data/ActivityShapes";

/**
 * Holy Water (2024): replacing one attack of the Attack action, throw the flask at a creature you can
 * see within 20 feet; a Dexterity save against 8 + your Dexterity modifier and proficiency bonus or
 * 2d8 radiant if it is a Fiend or an Undead, nothing on a success. The official item's shape: Throw.
 */
export default class HolyWater extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Throw",
      addItemConsume: true,
      activationCondition: "In place of one attack of the Attack action; roll the damage only against a Fiend or an Undead (nothing else is harmed)",
      noTemplate: true,
      data: {
        duration: instantDuration(),
        damage: damagePatch({ onSave: "none" }),
      },
    };
  }

}
