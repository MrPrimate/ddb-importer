import DDBEnricherData from "../data/DDBEnricherData";
import { activityDuration, enchantRestrictions } from "../data/ActivityShapes";

/**
 * Superior Shifting (Exploring Eberron) changes the Shifting trait: one more use, one use back on a
 * Short Rest and all on a Long Rest, a 10 minute shift, and shifting at the start of your turn with
 * no action. The feat carries those changes as an enchantment on Shifting, so a compendium copy
 * brings them as well as an import. The character importer's enchantment step applies it to
 * Shifting; added from the compendium, a Modify Item advancement applies a copy instead. The shift's
 * enchantments take the Shift activity's duration (Shifting), so changing that lengthens the shift.
 */
export default class SuperiorShifting extends DDBEnricherData {

  static ACTIVITY_ID = "ddbSupShiftEnc01";

  static EFFECT_ID = "ddbSupShiftEff01";

  static ADVANCEMENT_ID = "ddbSupShiftAdv01";

  /** The enchantment the Modify Item advancement applies, a copy no activity links. */
  static ADVANCEMENT_EFFECT_ID = "ddbSupShiftAeff1";

  static NAME = "Superior Shifting";

  static ACTIVITY_NAME = "Apply Superior Shifting";

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.ENCHANT;
  }

  override get activity(): IDDBActivityData {
    return {
      name: SuperiorShifting.ACTIVITY_NAME,
      id: SuperiorShifting.ACTIVITY_ID,
      activationType: "special",
      activationCondition: "Applied to Shifting on import; apply to your Shifting trait by hand otherwise",
      targetType: "self",
      data: {
        // the feat's "lasts 10 minutes" must not become the enchantment's duration
        duration: activityDuration({ units: "perm", concentration: false }),
        restrictions: enchantRestrictions({ type: "feat", categories: ["race"] }),
      },
    };
  }

  get enchantEffect(): IDDBEffectHint {
    return {
      name: SuperiorShifting.NAME,
      type: "enchant",
      activityMatch: SuperiorShifting.ACTIVITY_NAME,
      options: {
        durationSeconds: null,
        expiry: null,
        description: "Superior Shifting: one more use of Shifting, one use regained on a Short Rest and all on a Long Rest, and the shift lasts 10 minutes.",
      },
      changes: [
        DDBEnricherData.ChangeHelper.addChange("+ 1", 20, "system.uses.max"),
        DDBEnricherData.ChangeHelper.overrideRecoveryChange([
          { period: "sr", type: "formula", formula: "1" },
          { period: "lr", type: "recoverAll" },
        ]),
        DDBEnricherData.ChangeHelper.overrideChange("10", 20, "activities[enchant].duration.value"),
        DDBEnricherData.ChangeHelper.overrideChange("Or at the start of your turn, no action required", 20, "activities[enchant].activation.condition"),
      ],
      data: {
        _id: SuperiorShifting.EFFECT_ID,
        system: { magical: false },
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    const effect = this.enchantEffect;
    return [effect, DDBEnricherData.modifyItemEffectCopy(effect, SuperiorShifting.ADVANCEMENT_EFFECT_ID)];
  }

  override get override(): IDDBOverrideData | null {
    if (this.ddbParser.isMuncher) return null;
    return {
      data: {
        flags: {
          ddbimporter: {
            transferEnchantment: {
              targetItemName: "Shifting",
              effectId: SuperiorShifting.EFFECT_ID,
              activityId: SuperiorShifting.ACTIVITY_ID,
            },
          },
        },
      },
    };
  }

  override get additionalAdvancements(): I5eAdvancement[] {
    return [
      this.modifyItemAdvancement({
        id: SuperiorShifting.ADVANCEMENT_ID,
        name: SuperiorShifting.NAME,
        level: 0,
        effectId: SuperiorShifting.ADVANCEMENT_EFFECT_ID,
        identifiers: ["feat:shifting"],
      }),
    ];
  }

}
