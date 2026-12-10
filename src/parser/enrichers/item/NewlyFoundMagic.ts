import DDBEnricherData from "../data/DDBEnricherData";
import { permanentDuration } from "../data/ActivityShapes";

/**
 * Newly Found Magic (Obojima: Tales from the Tall Grass): you learn a random 3rd-level spell for good
 * and can cast it once per Long Rest without a spell slot; it doesn't count against your active
 * potions. Drink applies a permanent reminder effect; the random spell and its free cast are added by
 * hand (the parse targeted a touched creature).
 */
export default class NewlyFoundMagic extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Drink",
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      activationCondition: "Learn a random 3rd-level spell: add it with a free cast once per Long Rest",
      data: {
        duration: permanentDuration(),
      } as Partial<I5eActivity>,
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Newly Found Magic",
        options: {
          transfer: false,
          durationSeconds: null,
          description: "You learned a random 3rd-level spell. You can cast it without expending a spell slot once per Long Rest. The effect is permanent and doesn't count against the potions affecting you.",
        },
      },
    ];
  }

}
