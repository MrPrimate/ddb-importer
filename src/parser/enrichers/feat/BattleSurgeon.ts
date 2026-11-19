import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Grim Hollow Medician of the Morbus Doctore, the "Battle Surgeon" DDB action. The parser reads
 * "spend three Hit Point Dice" as your own cost, but the dice belong to the creature you treat with
 * Triage Expert's Blood and Bone, so the activity spends nothing.
 */
export default class BattleSurgeon extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      activationType: "special",
      activationCondition: "You use Blood and Bone: the creature spends three Hit Point Dice to end a condition instead of healing",
      targetType: "creature",
      noConsumeTargets: true,
    };
  }

}
