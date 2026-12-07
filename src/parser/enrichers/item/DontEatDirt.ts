import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Don't Eat Dirt (Obojima: Tales from the Tall Grass): for 10 days you are immune to the Prone
 * condition, even by choice. The parse had no effect.
 */
export default class DontEatDirt extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Drink",
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      data: {
        duration: { value: "10", units: "day", special: "", override: true },
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Don't Eat Dirt",
        changes: [DDBEnricherData.ChangeHelper.conditionImmunityChange("prone")],
        options: {
          transfer: false,
          durationSeconds: 864000,
          description: "Immune to the Prone condition, even by choice: whenever you would fall Prone, you stand up instead.",
        },
      },
    ];
  }

}
