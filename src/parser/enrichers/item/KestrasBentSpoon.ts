import { itemFeature } from "./_ItemActivities";
import DDBEnricherData from "../data/DDBEnricherData";
import { activityRange, instantDuration, specialDuration } from "../data/ActivityShapes";

/**
 * Kestra's Bent Spoon (The Griffon's Saddlebag: Book Two): three runes. Seera, once per dawn (DDB's
 * use): while the spoon is on you and you roll psychic damage, one of the damage dice deals its
 * maximum (no action; DDB's utility, made the self use). Tox: touching poison tarnishes the spoon
 * until the next dawn (a utility). Ulm only improves the flavor of a dish (text).
 */
export default class KestrasBentSpoon extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Seera",
      activationType: "special",
      activationCondition: "While the spoon is on your person and you roll psychic damage, focus on it (no action required): one of the damage dice deals its maximum",
      overrideActivation: true,
      addItemConsume: true,
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      data: {
        duration: instantDuration(),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Tox", {
        condition: "The spoon touches a poison: it tarnishes and dims until the next dawn",
        range: activityRange({ units: "touch", value: "" }),
        duration: specialDuration("Until the next dawn"),
      }),
    ];
  }

}
