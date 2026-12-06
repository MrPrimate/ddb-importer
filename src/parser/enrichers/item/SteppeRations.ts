import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Steppe Rations (Humblewood Tales): eating a bar gives Resistance to cold damage for 1 hour, a benefit
 * you can have for only 1 hour a day. DDB's parse lasted a day with no effect.
 */
export default class SteppeRations extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Eat",
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      data: {
        duration: { value: "1", units: "hour", special: "", override: true },
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Steppe Rations",
        changes: [DDBEnricherData.ChangeHelper.damageResistanceChange("cold")],
        options: { transfer: false, durationSeconds: 3600, description: "Resistance to cold damage. You can benefit from this for only 1 hour per day." },
      },
    ];
  }

}
