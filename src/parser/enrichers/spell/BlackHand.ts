import DDBEnricherData from "../data/DDBEnricherData";
import { slotFreeActivity } from "./_SlotFreeActivity";

/**
 * A hit applies the spell's effect: the target has Disadvantage on attack rolls, Constitution checks
 * and Constitution saves, and (with AC5e) the caster has Advantage on attacks against it. DDB's
 * separate save is the repeat save at the end of each of the target's turns, which ends the effect;
 * it is a slot-free activity with no effect of its own.
 */
export default class BlackHand extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      data: {
        target: {
          override: true,
          affects: { count: "1", type: "creature", choice: false, special: "" },
          template: {},
        },
      },
    };
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Repeat Save",
        type: DDBEnricherData.ACTIVITY_TYPES.SAVE,
        activation: { type: "special", value: 1, condition: "At the end of each of the target's turns; a success ends the spell on it" },
        build: {
          noeffect: true,
          generateSave: true,
          generateDamage: false,
          saveOverride: { ability: ["con"], dc: { calculation: "spellcasting", formula: "" } },
        },
      }),
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Black Hand",
        activityMatch: "Cast",
        options: {
          description: "Disadvantage on attack rolls, Constitution checks and Constitution saving throws, and the caster has Advantage on attack rolls against you. Repeat the Constitution saving throw at the end of each of your turns, ending the spell on you on a success.",
        },
        changes: [
          DDBEnricherData.ChangeHelper.disadvantageAttackChange(),
          DDBEnricherData.ChangeHelper.disadvantageAbilityCheckChange("con"),
          DDBEnricherData.ChangeHelper.disadvantageAbilitySaveChange("con"),
        ],
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eChange("effectOriginTokenId === tokenId", 20, "flags.automated-conditions-5e.grants.attack.advantage"),
        ],
      },
    ];
  }

}
