import DDBEnricherData from "../data/DDBEnricherData";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Astounding Vigor (Obojima: Tales from the Tall Grass): drinking gives Temporary Hit Points equal to
 * your Hit Point maximum, lasting 24 hours or until they are lost (the parse had a bare utility). A
 * 24-hour effect tracks them, as dnd5e's Temporary Hit Points have no expiry of their own.
 */
export default class AstoundingVigor extends DDBEnricherData {

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.HEAL;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Drink",
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      data: {
        healing: DDBEnricherData.basicDamagePart({ customFormula: "@attributes.hp.max", types: ["temphp"] }),
        duration: activityDuration({ units: "hour", value: "24", special: "Or until the Temporary Hit Points are lost" }),
      } as Partial<I5eActivity>,
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Astounding Vigor",
        options: {
          transfer: false,
          durationSeconds: 86400,
          description: "Temporary Hit Points equal to your Hit Point maximum, for 24 hours or until they are lost. When this effect expires, remove any of those Temporary Hit Points you still have.",
        },
      },
    ];
  }

}
