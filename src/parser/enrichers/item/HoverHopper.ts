import DDBEnricherData from "../data/DDBEnricherData";
import SystemHelpers from "../../../lib/SystemHelpers";
import { specialDuration } from "../data/ActivityShapes";

/**
 * Hover Hopper (Obojima: Tales from the Tall Grass): balloons that inflate and deflate on a command
 * word. While inflated and attached to you, falling damage you take is halved (Resistance to
 * falling damage where dnd5e has it) and your standing long and high jumps reach your Strength or
 * Dexterity score in feet (by hand). Inflate applies the effect; deleting it deflates them.
 */
export default class HoverHopper extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Inflate",
      activationType: "special",
      activationCondition: "Speak the command word; delete the effect to deflate the balloons",
      overrideActivation: true,
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      data: {
        duration: specialDuration("Until you deflate the balloons"),
      } as Partial<I5eActivity>,
    };
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Hover Hopper: Inflated",
        changes: SystemHelpers.dnd5eSupports("fallingResistance") ? [helper.damageResistanceChange("falling")] : [],
        options: {
          transfer: false,
          durationSeconds: null,
          description: "Falling damage you take is halved, and the distance of your standing long and high jumps is equal to your Strength or Dexterity score in feet.",
        },
      },
    ];
  }

}
