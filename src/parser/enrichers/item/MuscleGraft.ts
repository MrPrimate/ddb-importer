import DDBEnricherData from "../data/DDBEnricherData";

/**
 * A cursed graft with two unrelated Constitution saves: one when you attune,
 * and a weekly one against turning into a Vampire Spawn. DDB text writes the
 * first as "DC 15 Constitution save" and the second as a "saving throw", and a
 * single parsed activity can only carry one, so both are built here.
 *
 * The Strength increase is a DDB modifier and already has its own effect.
 */
export default class MuscleGraft extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Attunement Save",
      targetType: "self",
      activationType: "special",
      activationCondition: "When you become attuned to the graft",
      data: {
        // made as the creature attunes, so usable before the item is attuned
        visibility: { requireMagic: false },
        save: {
          ability: ["con"],
          dc: {
            calculation: "",
            formula: "15",
          },
        },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: {
          name: "Curse: Weekly Save",
          type: DDBEnricherData.ACTIVITY_TYPES.SAVE,
        },
        build: {
          generateSave: true,
          generateTarget: true,
          generateActivation: true,
          generateConsumption: false,
          generateDamage: false,
          activationOverride: {
            type: "special",
            condition: "At the end of each week while the curse lasts",
          },
          saveOverride: {
            ability: ["con"],
            dc: {
              calculation: "",
              formula: "10",
            },
          },
        },
        overrides: {
          targetType: "self",
        },
      },
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Muscle Graft: Constitution Loss",
        activityMatch: "Attunement Save",
        options: {
          transfer: false,
        },
        changes: [
          DDBEnricherData.ChangeHelper.clampedSubtractChange("2", 1, 2, "system.abilities.con.value"),
        ],
      },
    ];
  }

}
