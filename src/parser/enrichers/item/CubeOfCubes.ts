import DDBEnricherData from "../data/DDBEnricherData";
import { itemCast } from "./_ItemActivities";

/**
 * Cube of Cubes (Obojima: Tales from the Tall Grass): once per dawn an action solves a side of the
 * puzzle, casting the spell a d6 picks: Water Bullet, Forest Guard, Cure Wounds, Enlarge/Reduce,
 * Flaming Sphere or Pacify Person, with a +7 spell attack bonus and a DC 15 save. Solve a Side rolls
 * the d6 and spends the dawn use; the six casts are free, as part of that action. The puzzle's +4
 * spellcasting modifier (Cure Wounds' healing) is by hand, as a cast can't set a flat modifier.
 */
export default class CubeOfCubes extends DDBEnricherData {

  static SPELLS = ["Water Bullet", "Forest Guard", "Cure Wounds", "Enlarge/Reduce", "Flaming Sphere", "Pacify Person"];

  override get activity(): IDDBActivityData {
    return {
      name: "Solve a Side",
      activationType: "action",
      activationCondition: "Roll a d6 and cast the matching spell as part of this action: 1 Water Bullet, 2 Forest Guard, 3 Cure Wounds, 4 Enlarge/Reduce, 5 Flaming Sphere, 6 Pacify Person. Spells use a +4 spellcasting modifier",
      overrideActivation: true,
      noTemplate: true,
      data: {
        roll: { formula: "1d6", name: "Puzzle Side", prompt: false, visible: true },
        range: { value: null, units: "self", special: "", override: true },
        duration: { value: "", units: "inst", special: "", override: true },
      } as Partial<I5eActivity>,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return CubeOfCubes.SPELLS.map((spell) => itemCast(spell, { dc: 15, attack: 7 }));
  }

}
