import DDBEnricherData from "../data/DDBEnricherData";
import { damagePatch } from "../data/ActivityShapes";

/**
 * DDB sends the damage as an "additional" subtype dnd5e has no type for. The d8s pick the type, so
 * the part offers all eight. A higher slot adds 1d6 of that type, and only the 1d6: the part sets
 * no dice-count scaling, which dnd5e would otherwise add to the 2d8 as well. The leap to another
 * creature on matching d8s is the caster's to roll again.
 */
export default class ChaosBolt extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      data: {
        damage: damagePatch({
          parts: [
            DDBEnricherData.basicDamagePart({
              number: 2,
              denomination: 8,
              bonus: "1d6",
              types: ["acid", "cold", "fire", "force", "lightning", "poison", "psychic", "thunder"],
              scalingMode: "whole",
              scalingNumber: 0,
              scalingFormula: "1d6",
            }),
          ],
        }),
      },
    };
  }

}
