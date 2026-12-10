import DDBEnricherData from "../data/DDBEnricherData";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Absorbing Tattoo (Tasha's Cauldron of Everything), one record per damage type plus the root,
 * where the DM picks the color: resistance to that type (DDB's modifier), and once per dawn a
 * reaction to become immune to one instance of it and regain half the damage, as the official copy.
 */
export default class AbsorbingTattoo extends DDBEnricherData {

  get damageType(): string | null {
    const name = this.ddbName;
    return name.includes(",") ? (name.split(",").pop() ?? "").trim().toLowerCase() : null;
  }

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    const damage = this.damageType ? `${this.damageType} damage` : "damage of the tattoo's type";
    return {
      type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
      addItemConsume: true,
      activationType: "reaction",
      activationCondition: `When you take ${damage}: immunity to that instance, and you regain hit points equal to half the damage you would have taken`,
      targetType: "self",
      data: {
        name: "Damage Absorption",
        duration: instantDuration(),
      },
    };
  }

}
