import DDBEnricherData from "../data/DDBEnricherData";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Elixir of Omnimind (Obojima: Tales from the Tall Grass): for the next minute you can concentrate
 * on two spells at once, making a separate save for each when concentration is tested. The effect
 * raises dnd5e's concentration limit, which otherwise ends the first spell when the second starts;
 * dnd5e prompts one save, so the second is by hand.
 */
export default class ElixirOfOmnimind extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Drink",
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      data: {
        duration: activityDuration({ units: "minute", value: "1" }),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Elixir of Omnimind",
        changes: [DDBEnricherData.ChangeHelper.upgradeChange("2", 20, "system.attributes.concentration.limit")],
        options: {
          transfer: false,
          durationSeconds: 60,
          description: "You can concentrate on two spells at the same time. When you must make a Constitution saving throw to maintain concentration, make a separate saving throw for each spell, and on a failure end only that spell's concentration effect (the save card's button ends both). When the potion ends, end one of the spells.",
        },
      },
    ];
  }

}
