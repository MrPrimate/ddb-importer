import DDBEnricherData from "../../data/DDBEnricherData";
import _BloodHunter from "./_BloodHunter";
import { durationPatch } from "../../data/ActivityShapes";

/**
 * Order of the Ghostslayer, 7th level. Steps into the veil between the planes
 * for a number of rounds equal to the hemocraft modifier.
 *
 * The force damage for ending a turn inside an object, and the shunt damage on
 * expiry, are applied manually.
 */
export default class AetherWalk extends _BloodHunter {

  // a getter: the subclass identifier depends on the dnd5e version and the class's ruleset
  get scale(): string {
    return `@scale.${this.subclassIdentifier("Order of the Ghostslayer")}.aether-walk`;
  }

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Aether Walk",
      useActivitySnippet: true,
      targetType: "self",
      rangeSelf: true,
      activationType: "special",
      activationCondition: "At the start of your turn, while not incapacitated",
      // spends one of the feature's own uses
      addItemConsume: true,
      data: {
        // an active effect duration is numeric, so the formula lives here only
        duration: durationPatch({
          value: `max(1, ${this.hemocraftModifier})`,
          units: "round",
        }),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Between Planes",
        activityMatch: "Aether Walk",
        options: {
          description: "Move through other creatures and objects as if they were difficult terrain, and see and affect creatures and objects on the Ethereal Plane. Lasts a number of rounds equal to your Hemocraft modifier (minimum of 1 round).",
        },
      },
    ];
  }

  override get override(): IDDBOverrideData {
    return {
      uses: this._getUsesWithSpent({
        type: "class",
        name: "Aether Walk",
        max: this.scale,
        period: "sr",
      }),
    };
  }

}
