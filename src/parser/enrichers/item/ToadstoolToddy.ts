import DDBEnricherData from "../data/DDBEnricherData";

/** Toadstool Toddy (Grim Hollow Campaign Guide): a Humanoid who drinks it has Immunity to Fire and Cold damage for 1 hour. */
export default class ToadstoolToddy extends DDBEnricherData {

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Drink",
      targetSelf: true,
      data: { duration: { value: "1", units: "hour", special: "", override: true } },
    };
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [{
      name: "Toadstool Toddy",
      activityMatch: "Drink",
      changes: [helper.damageImmunityChange("fire"), helper.damageImmunityChange("cold")],
      options: { transfer: false, durationSeconds: 3600, description: "A Humanoid who drinks it has Immunity to Fire and Cold damage." },
    }];
  }

}
