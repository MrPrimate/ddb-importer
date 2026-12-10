import DDBEnricherData from "../data/DDBEnricherData";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Tempest Griffon Bracers (The Griffon's Saddlebag: Book Two): +5 feet of speed (DDB's effect). Once
 * per dawn (DDB's use) an action and the command word let you appear beside up to 3 creatures you
 * can see within 60 feet, making a melee weapon attack against each with your own weapon; each takes
 * an extra 2d8 lightning on a hit, or half as much on a miss (Plume of Sparks, DDB's damage roll, the
 * half by hand). You then teleport beside one target or back to where you started.
 */
export default class TempestGriffonBracers extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Plume of Sparks",
      activationType: "action",
      activationCondition: "Make a melee weapon attack against each target with your own weapon: each takes this damage on a hit, or half as much on a miss. Then teleport to an unoccupied space within 5 feet of one target, or back to your original space",
      targetType: "creature",
      targetCount: "3",
      noTemplate: true,
      data: {
        range: { value: "60", units: "ft", special: "", override: true },
        duration: instantDuration(),
      } as Partial<I5eActivity>,
    };
  }

}
