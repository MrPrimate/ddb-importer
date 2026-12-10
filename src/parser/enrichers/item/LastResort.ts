import DDBEnricherData from "../data/DDBEnricherData";
import { specialDuration } from "../data/ActivityShapes";

/**
 * Last Resort (Obojima: Tales from the Tall Grass): a crystalline cocoon forms around you, complete at
 * the start of your next turn. Nothing can reach or move you while it lasts, it is immune to all
 * damage, and you need neither food nor air. It lasts a d4 count of a d6 unit of time (hours to
 * decades). Drink rolls both as one number, the d6 in the tens and the d4 in the ones, and applies an
 * effect with immunity to all damage and the Incapacitated condition of the stasis, removed by hand
 * when the time is up (the parse read a turn). The cocoon forms at the start of your next turn, so the
 * card says to apply the effect then.
 */
export default class LastResort extends DDBEnricherData {

  static TIME = "1 hours, 2 days, 3 weeks, 4 months, 5 years, 6 decades";

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Drink",
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      activationCondition: `The cocoon forms fully at the start of your next turn: apply the Cocoon effect then. Cocoon Time: the tens digit is the unit (${LastResort.TIME}), the ones digit the count`,
      data: {
        roll: { formula: "1d6 * 10 + 1d4", name: "Cocoon Time", prompt: false, visible: true },
        duration: specialDuration("1d4 of a d6 unit of time (click Cocoon Time on the card)"),
      } as Partial<I5eActivity>,
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Last Resort: Cocoon",
        statuses: ["Incapacitated"],
        changes: [
          DDBEnricherData.ChangeHelper.addChange("ALL", 20, "system.traits.di.value"),
          // Incapacitated alone still lets you move; the cocoon can't be moved
          DDBEnricherData.ChangeHelper.movementMultiplierChange("0", 20),
        ],
        options: {
          transfer: false,
          expiry: null,
          durationSeconds: null,
          description: `You are in stasis inside a crystalline cocoon: you can't be contacted or interacted with, the cocoon is immune to all damage and can't be moved or destroyed short of a wish spell, and you don't need to eat or breathe. It lasts the rolled time (${LastResort.TIME}): delete this effect when it ends.`,
        },
      },
    ];
  }

}
