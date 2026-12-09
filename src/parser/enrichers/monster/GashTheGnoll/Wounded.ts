import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/** Gash's lasting disadvantage on Wisdom checks and saving throws, which lesser restoration ends. */
export default class Wounded extends _MonsterFeatureSupport {

  override get effects(): IDDBEffectHint[] {
    if (!(/\bdisadvantage on Wisdom checks and Wisdom saving throws\b/i).test(this.text)) return [];
    const C = _MonsterFeatureSupport.ChangeHelper;
    return [
      {
        name: "Wounded",
        options: {
          transfer: true,
          description: "Disadvantage on Wisdom checks and Wisdom saving throws. A lesser restoration spell ends it.",
        },
        changes: [
          C.disadvantageAbilityCheckChange("wis"),
          C.disadvantageAbilitySaveChange("wis"),
        ],
      },
    ];
  }

}
