import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Grim Hollow Witch Hunter, the "Dodge Spells" DDB action. DDB builds it as a save the target
 * makes against your Wisdom, but the Wisdom save is yours, against the caster's spell save DC, so
 * it is a reaction you roll the save for from the sheet.
 */
export default class DodgeSpells extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      activationType: "reaction",
      activationCondition: "A spell targets only you and creates no area of effect: Wisdom save against the caster's spell save DC",
      targetType: "self",
      rangeSelf: true,
    };
  }

}
