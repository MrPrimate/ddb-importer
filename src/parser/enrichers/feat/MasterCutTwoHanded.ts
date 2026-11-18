import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Obojima Tellu and Scale's Master Cut, the "Master Cut: Two Handed" DDB action: wielding a
 * versatile weapon in two hands, a reaction when an enemy within reach misses you with a melee
 * weapon attack. It makes a Dexterity save (DC 8 + Strength + proficiency) or is knocked Prone.
 */
export default class MasterCutTwoHanded extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      activationCondition: "An enemy within your reach misses you with a melee weapon attack",
      targetType: "creature",
      targetCount: 1,
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Master Cut: Prone",
        activityMatch: "Master Cut: Two Handed",
        statuses: ["prone"],
        options: {
          durationSeconds: null,
          expiry: null,
        },
      },
    ];
  }

}
