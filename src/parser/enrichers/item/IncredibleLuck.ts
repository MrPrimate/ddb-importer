import DDBEnricherData from "../data/DDBEnricherData";
import { specialDuration } from "../data/ActivityShapes";

/**
 * Incredible Luck (Obojima: Tales from the Tall Grass): Advantage on the next 1d4 ability checks,
 * attack rolls or saving throws you make. Drink rolls the d4; the Advantage is an AC5e opt-in on
 * each of those rolls, or without AC5e Advantage on every d20 roll, removed by hand once the count is
 * used up in both cases.
 */
export default class IncredibleLuck extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Drink",
      activationCondition: "Click Lucky Rolls on the card for the number of lucky rolls",
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      data: {
        roll: { formula: "1d4", name: "Lucky Rolls", prompt: false, visible: true },
        duration: specialDuration("Until you have used the rolled number of Advantages"),
      } as Partial<I5eActivity>,
    };
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    const name = "Incredible Luck";
    const options = (description: string) => ({ transfer: false, durationSeconds: null, description });
    return [
      {
        name,
        ac5eOnly: true,
        ac5eChanges: [
          helper.ac5eChange(`optin; name=${name}; description=One of your lucky rolls`, 20, "flags.automated-conditions-5e.d20.advantage"),
        ],
        options: options("Advantage on the next 1d4 (the Lucky Rolls roll on the Drink card) ability checks, attack rolls or saving throws you make. Remove this effect when they are used up."),
      },
      {
        name,
        ac5eNever: true,
        changes: [helper.ruleAdvantageChange("d20")],
        options: options("Advantage on the next 1d4 (the Lucky Rolls roll on the Drink card) ability checks, attack rolls or saving throws you make. Count them, and remove this effect when they are used up."),
      },
    ];
  }

}
