import DDBEnricherData from "../data/DDBEnricherData";
import { specialRange, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Helm of the Ruby Dragon (The Griffon's Saddlebag: Book Two): Advantage on Investigation and
 * telepathy 30 feet (DDB's effect). Once per dawn your breath weapon can be a concussive blast (DDB's
 * damage activity and Stunned effect, renamed and aimed at the creatures that fail the breath
 * weapon's save): force damage instead of its type, and a creature that fails takes an extra 2d6
 * psychic damage and is stunned until the end of your next turn.
 */
export default class HelmOfTheRubyDragon extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Concussive Breath",
      activationType: "special",
      activationCondition: "When you use your breath weapon: it deals force damage instead of its normal type, and each creature that fails its saving throw takes this extra psychic damage and is stunned until the end of your next turn",
      overrideActivation: true,
      noTemplate: true,
      data: {
        range: specialRange("Your breath weapon's area"),
        target: targetPatch({
          type: "creature",
          count: "",
          choice: false,
          special: "Each creature that fails the save against your breath weapon",
          template: templatePatch({ count: "", contiguous: false, type: "", size: "", units: "ft" }),
          override: true,
        }),
      } as Partial<I5eActivity>,
    };
  }

}
