import DDBEnricherData from "../data/DDBEnricherData";
import utils from "../../../lib/Utils";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Dragon Horn Pauldron (The Griffon's Saddlebag: Book Two): +1 AC (DDB's) and resistance to the
 * damage type of the dragon whose horn it is (a disabled effect per type, one to enable). When a
 * save would halve damage of that type, a reaction turns a success into no damage.
 */
export default class DragonHornPauldron extends DDBEnricherData {

  static TYPES: [string, string][] = [
    ["acid", "black or copper"],
    ["cold", "silver or white"],
    ["fire", "brass, gold or red"],
    ["lightning", "blue or bronze"],
    ["poison", "green"],
  ];

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Shrug Off the Blast",
      activationType: "reaction",
      activationCondition: "When you are subjected to an effect that allows a saving throw to take only half damage of the pauldron's resisted type: on a successful save you take no damage instead",
      overrideActivation: true,
      noConsumeTargets: true,
      data: {
        duration: instantDuration(),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return DragonHornPauldron.TYPES.map(([type, dragons]) => ({
      name: `Dragon Horn Pauldron: ${utils.capitalize(type)} Resistance`,
      changes: [helper.damageResistanceChange(type)],
      options: {
        transfer: true,
        disabled: true,
        durationSeconds: null,
        expiry: null,
        description: `Resistance to ${type} damage, from a ${dragons} dragon's horn. Enable the effect for the pauldron's dragon.`,
      },
    }));
  }

}
