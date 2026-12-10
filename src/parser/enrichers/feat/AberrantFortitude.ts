import DDBEnricherData from "../data/DDBEnricherData";
import { rollPatch } from "../data/ActivityShapes";

export default class AberrantFortitude extends DDBEnricherData {
  override get usesOnActivity(): boolean {
    return true;
  }

  override get activity(): IDDBActivityData {
    return {
      noConsumeTargets: true,
      addActivityConsume: true,
      data: {
        roll: rollPatch({ formula: `@scale.${this.parentIdentifier}.die`, name: "Roll bonus" }),
      },
    };
  }

  override get additionalAdvancements(): I5eAdvancement[] {
    // to do determine advancement here
    return [
      DDBEnricherData.AdvancementBuilder.buildDiceScale({
        name: this.name,
        identifier: "die",
        hint: "A scale value which can be updated by its Greater Mark feat.",
        scale: { 0: { number: 1, faces: 4 } },
      }),
    ];
  }
}
