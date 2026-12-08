import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Incredible Luck (Obojima: Tales from the Tall Grass): Advantage on the next 1d4 ability checks,
 * attack rolls or saving throws you make. Drink rolls the d4; the Advantage is an AC5e opt-in on
 * each of those rolls, removed by hand once the count is used up. Without AC5e the effect only
 * describes it: dnd5e enables any effect an activity applies, so a disabled toggle would arrive
 * switched on, granting Advantage on every roll.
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
        duration: { value: "", units: "spec", special: "Until you have used the rolled number of Advantages", override: true },
      } as Partial<I5eActivity>,
    };
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    const name = "Incredible Luck";
    return [
      {
        name,
        ac5eChanges: [
          helper.ac5eChange(`optin; name=${name}; description=One of your lucky rolls`, 20, "flags.automated-conditions-5e.d20.advantage"),
        ],
        options: {
          transfer: false,
          durationSeconds: null,
          description: "Advantage on the next 1d4 (the Lucky Rolls roll on the Drink card) ability checks, attack rolls or saving throws you make. Remove this effect when they are used up.",
        },
      },
    ];
  }

}
