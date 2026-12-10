import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/**
 * "Any damage Onyx would take is reduced to 0. She has advantage on ability checks and saving
 * throws": immunity to every damage type, and Advantage on checks and saves.
 */
export default class RelativeSize extends _MonsterFeatureSupport {

  override get effects(): IDDBEffectHint[] {
    const noDamage = (/\bAny damage [\w ]+? would take is reduced to 0\b/i).test(this.text);
    const advantage = (/\bhas advantage on ability checks and saving throws\b/i).test(this.text);
    if (!noDamage && !advantage) return [];
    const C = _MonsterFeatureSupport.ChangeHelper;
    return [
      {
        name: "Relative Size",
        options: { transfer: true },
        changes: [
          ...(noDamage ? [C.addChange("ALL", 20, "system.traits.di.value")] : []),
          ...(advantage ? [C.ruleAdvantageChange("check"), C.ruleAdvantageChange("save")] : []),
        ],
      },
    ];
  }

}
