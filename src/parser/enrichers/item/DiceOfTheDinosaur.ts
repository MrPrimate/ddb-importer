import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity, itemUses } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Dice of the Dinosaur (Dr Dhrolin's Dictionary of Dinosaurs): the first roll each day summons the
 * dinosaur on the face rolled (Iguanodon, Centrosaurus, Utahraptor, Zuul, Giraffatitan,
 * Tyrannosaurus), Hostile to the roller, somewhere within a mile. Roll the Dice rolls the d6 and
 * spends nothing; Summon Dinosaur follows the day's first roll and spends the daily use. The
 * dinosaurs are this book's stat blocks with no actor of ours, so the summon carries one blank
 * profile per face, as the Orc Stone does, and keeps its own disposition. A slain dinosaur's face
 * turns blank (by hand).
 */
export default class DiceOfTheDinosaur extends DDBEnricherData {

  static FACES = ["Iguanodon", "Centrosaurus", "Utahraptor", "Zuul", "Giraffatitan", "Tyrannosaurus"];

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Roll the Dice",
      activationType: "special",
      activationCondition: "Roll the die: the first roll each day summons the dinosaur on the face rolled (1 to 6 in the order listed), and blank faces can't come up",
      overrideActivation: true,
      noConsumeTargets: true,
      data: {
        roll: { prompt: false, visible: true, formula: "1d6", name: "Face Rolled" },
        duration: instantDuration(),
      } as Partial<I5eActivity>,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemActivity("Summon Dinosaur", DDBEnricherData.ACTIVITY_TYPES.SUMMON, {
        activationType: "special",
        activationCondition: "The day's first roll: the dinosaur on the face rolled appears within 1 mile, Hostile to you and seeking you out. If slain it becomes amber worth 100 gp times its number and its face turns blank; alive at the next dawn, it vanishes",
        overrideActivation: true,
        noConsumeTargets: false,
        addItemConsume: true,
        data: {
          summon: { mode: "", prompt: true },
          profiles: DiceOfTheDinosaur.FACES.map((name) => ({ name, count: "1" })),
          // hostile to the roller, so it keeps its own disposition
          match: { proficiency: false, attacks: false, saves: false, disposition: false },
          bonuses: { ac: "", hp: "", attackDamage: "", saveDamage: "", healing: "" },
          range: { value: "1", units: "mi", special: "", override: true },
          duration: { value: "", units: "spec", special: "Until slain, or the next dawn", override: true },
        } as Partial<I5eActivity>,
      }),
    ];
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "1", [{ period: "day", type: "recoverAll" }]);
  }

}
