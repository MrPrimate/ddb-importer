import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Pendant of Prismatic Protection (Monsters of Drakkenheim): 3 charges regained on a Long Rest
 * (DDB's). When you take Acid, Cold, Fire, Lightning or Poison damage, a Reaction and 1 charge give
 * Resistance to that type until the end of your next turn: one effect per type on DDB's reaction,
 * picked when it is used.
 */
export default class PendantOfPrismaticProtection extends DDBEnricherData {

  static TYPES = ["acid", "cold", "fire", "lightning", "poison"];

  override get activity(): IDDBActivityData {
    return {
      name: "Prismatic Protection",
      activationType: "reaction",
      activationCondition: "You take Acid, Cold, Fire, Lightning, or Poison damage: Resistance to that type until the end of your next turn",
      overrideActivation: true,
      targetSelf: true,
      rangeSelf: true,
      noTemplate: true,
    };
  }

  override get effects(): IDDBEffectHint[] {
    return PendantOfPrismaticProtection.TYPES.map((type) => {
      const label = `${type.charAt(0).toUpperCase()}${type.slice(1)}`;
      return {
        name: `Prismatic Protection: ${label}`,
        activityMatch: "Prismatic Protection",
        changes: [DDBEnricherData.ChangeHelper.unsignedAddChange(type, 20, "system.traits.dr.value")],
        options: {
          transfer: false,
          expiry: "sourceEnd",
          durationSeconds: null,
          description: `Resistance to ${label} damage until the end of your next turn.`,
        },
      };
    });
  }

}
