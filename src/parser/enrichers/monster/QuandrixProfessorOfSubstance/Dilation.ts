import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/**
 * The professor takes one of two forms until it uses Dilation again, is incapacitated or dies:
 * Expand (Large, Advantage on attack rolls and on Strength checks and saves) or Contract (Small,
 * 60 foot walking speed, attack rolls against it have Disadvantage, Advantage on Dexterity checks
 * and saves). The bonus action is a self utility carrying both forms; apply the chosen one.
 */
export default class Dilation extends _MonsterFeatureSupport {

  override get type(): IDDBActivityType {
    return _MonsterFeatureSupport.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      targetType: "self",
      noTemplate: true,
      // the two forms are alternatives: midi-qol would otherwise apply both
      data: { midiProperties: { chooseEffects: true } } as Partial<I5eActivity>,
    };
  }

  override get effects(): IDDBEffectHint[] {
    const C = _MonsterFeatureSupport.ChangeHelper;
    const labels = ["Expand", "Contract"];
    const expand = this.optionText("Expand", labels);
    const contract = this.optionText("Contract", labels);
    const effects: IDDBEffectHint[] = [];
    if (expand) {
      effects.push({
        name: "Dilation: Expand",
        activityTypesMatch: ["utility"],
        options: { description: `${expand} Ends when Dilation is used again, when the professor is incapacitated or dies, or when it dismisses the form: remove it then, and before applying Contract.` },
        changes: [
          C.overrideChange("lg", 20, "system.traits.size"),
          C.advantageAttackChange(),
          C.advantageAbilityCheckChange("str"),
          C.advantageAbilitySaveChange("str"),
        ],
      });
    }
    if (contract) {
      const speed = contract.match(/\bwalking speed increases to (\d+) feet\b/i)?.[1];
      effects.push({
        name: "Dilation: Contract",
        activityTypesMatch: ["utility"],
        options: { description: `${contract} Ends when Dilation is used again, when the professor is incapacitated or dies, or when it dismisses the form: remove it then, and before applying Expand.` },
        changes: [
          C.overrideChange("sm", 20, "system.traits.size"),
          ...(speed ? [C.upgradeChange(speed, 20, "system.attributes.movement.walk")] : []),
          C.advantageAbilityCheckChange("dex"),
          C.advantageAbilitySaveChange("dex"),
        ],
        midiChanges: [C.customChange("1", 20, "flags.midi-qol.grants.disadvantage.attack.all")],
        ac5eChanges: [C.ac5eChange("1", 20, "flags.automated-conditions-5e.grants.attack.disadvantage")],
      });
    }
    return effects;
  }

}
