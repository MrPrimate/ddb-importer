import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Arc Blade (Valda's Spire of Secrets): the one attack is made with the weapon used in the casting,
 * as a melee attack or a ranged spell attack, either at 15 feet.
 */
export default class ArcBlade extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Melee Attack",
    };
  }

  // the one attack can be melee or ranged; DDB's attackType only names the melee option
  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: {
          name: "Ranged Attack",
          type: DDBEnricherData.ACTIVITY_TYPES.ATTACK,
        },
        build: {
          generateAttack: true,
          generateDamage: true,
          attackData: {
            type: "ranged",
          },
        },
      },
    ];
  }

}
