import DDBEnricherData from "../../data/DDBEnricherData";
import { limitedUses, usesPatch } from "../../data/ActivityShapes";

/**
 * Drake Companion (Drakewarden). The later Drakewarden benefits that are the drake's ride on the
 * summon: Magic Fang and Empowered Bite as the Bite's extra damage, typed by the Draconic Essence
 * the summoned form carries; Bond of Fang and Scale (7) and Perfected Bond (15) as level-gated
 * effects giving the drake a Flying Speed equal to its Speed and growing it to Medium, then Large
 * (dnd5e resizes the token to match when its tokenSizeSync setting is on, the default).
 */
export default class DrakeCompanion extends DDBEnricherData {

  static BOND_EFFECT_ID = "drakeBondOfFang0";

  static PERFECTED_EFFECT_ID = "drakePerfectBond";

  // the options are modelled on this feature, so DDB's options are not built as documents
  override get noChoiceBuild(): boolean {
    return true;
  }

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.SUMMON;
  }

  override get activity(): IDDBActivityData {
    return {
      id: "summonDrakeComp1",
      name: "Summon After Long Rest",
      type: DDBEnricherData.ACTIVITY_TYPES.SUMMON,
      activationType: "action",
      addActivityConsume: true,
      data: {
        uses: limitedUses({
          max: "1",
          spent: null,
          period: "lr",
          override: true,
        }),
        // the effects' level gates count ranger levels
        visibility: {
          identifier: this.classIdentifier("Ranger"),
        },
        bonuses: {
          // the summoned form's Draconic Essence, resolved when the drake is summoned
          attackDamage: `@scale.${this.subclassIdentifier("Drakewarden")}.drake-companion[@summon.flags.ddbimporter.summons.subType]`,
        },
        // Small; Bond of Fang and Scale and Perfected Bond grow it
        creatureSizes: ["sm"],
      },
    };
  }

  override get override(): IDDBOverrideData {
    return {
      uses: usesPatch({
        max: "",
        recovery: [],
      }),
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: {
          name: "Restore Drake With Spell Slot",
          type: DDBEnricherData.ACTIVITY_TYPES.FORWARD,
        },
        build: {
        },
        overrides: {
          activationType: "action",
          data: {
            activity: {
              id: "summonDrakeComp1",
            },
            consumption: {
              targets: [
                {
                  type: "spellSlots",
                  value: "1",
                  target: "1",
                  scaling: { mode: "level", formula: "" },
                },
              ],
              scaling: {
                allowed: true,
                max: "",
              },
              spellSlot: true,
            },
            uses: usesPatch({ spent: null, max: "" }),
            midiProperties: {
              confirmTargets: "default",
            },
          },
        },
      },
    ];
  }

  growthEffect({ id, name, size, min, max, description }: {
    id: string; name: string; size: string; min: number; max: number | null; description: string;
  }): IDDBEffectHint {
    return {
      name,
      activityMatch: "Summon After Long Rest",
      changes: [
        DDBEnricherData.ChangeHelper.overrideChange(size, 20, "system.traits.size"),
        {
          ...DDBEnricherData.ChangeHelper.upgradeChange("@attributes.movement.speeds.walk", 20, "system.attributes.movement.speeds.fly"),
          replacement: "target",
        },
      ],
      options: {
        durationSeconds: null,
        expiry: null,
        description,
      },
      data: {
        _id: id,
        flags: { ddbimporter: { effectIdLevel: { min, max } } },
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      this.growthEffect({
        id: DrakeCompanion.BOND_EFFECT_ID,
        name: "Bond of Fang and Scale: Drake Mount",
        size: "med",
        min: 7,
        max: 14,
        description: "The drake is Medium and has a Flying Speed equal to its Speed, which it can't use while you ride it.",
      }),
      this.growthEffect({
        id: DrakeCompanion.PERFECTED_EFFECT_ID,
        name: "Perfected Bond: Large Drake",
        size: "lg",
        min: 15,
        max: null,
        description: "The drake is Large and has a Flying Speed equal to its Speed, which it can use while you ride it.",
      }),
    ];
  }

  override get parseAllChoiceFeatures(): boolean {
    return true;
  }

}
