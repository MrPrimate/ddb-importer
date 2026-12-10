import DDBEnricherData from "../../data/DDBEnricherData";
import { area } from "../../data/RegionBuilders";
import _Illrigger from "./_Illrigger";
import { durationPatch } from "../../data/ActivityShapes";

interface IHellstorm {
  label: string;
  ability: string;
  parts: I5eDamagePart[];
  /** The effect a failed save applies; Darkness has none, its region blinds instead. */
  effectName: string | null;
  statuses: string[];
  description: string;
  /** The storm's region blinds enemies while they stand in it. */
  blindsWhileInside: boolean;
}

/**
 * Master of Hell summons one of three hellstorms, picked as a choice on DDB. A character import
 * carries the choice and gets that storm; without one (muncher) every storm is built.
 *
 * Inferno's burning repeats its save at the end of each of the target's turns: a separate save
 * activity rolls it natively, and midi's OverTime drives it when installed. Darkness blinds every
 * enemy while it stands in the storm, so its placed region applies Blinded on entry and removes
 * it on exit rather than applying a timed effect.
 */
export default class MasterOfHell extends _Illrigger {

  static BURNING_SAVE = "Burning: End of Turn Save";

  static HELLSTORMS: IHellstorm[] = [
    {
      label: "Inferno",
      ability: "dex",
      parts: [
        DDBEnricherData.basicDamagePart({ number: 5, denomination: 10, type: "fire" }),
        DDBEnricherData.basicDamagePart({ number: 5, denomination: 10, type: "necrotic" }),
      ],
      effectName: "Burning",
      statuses: [],
      description: "At the end of each of its turns, the burning creature makes a Dexterity saving throw, taking 1d10 fire damage plus 1d10 necrotic damage on a failure, or ending the effect on a success. This hellfire can't be extinguished by nonmagical means.",
      blindsWhileInside: false,
    },
    {
      label: "Pestilence",
      ability: "con",
      parts: [
        DDBEnricherData.basicDamagePart({ number: 5, denomination: 10, type: "poison" }),
        DDBEnricherData.basicDamagePart({ number: 5, denomination: 10, type: "necrotic" }),
      ],
      effectName: "Pestilence: Poisoned",
      statuses: ["Poisoned"],
      description: "",
      blindsWhileInside: false,
    },
    {
      label: "Darkness",
      ability: "con",
      parts: [
        DDBEnricherData.basicDamagePart({ number: 10, denomination: 10, type: "cold" }),
      ],
      effectName: null,
      statuses: [],
      description: "",
      blindsWhileInside: true,
    },
  ];

  get hellstorms(): IHellstorm[] {
    const chosen = MasterOfHell.HELLSTORMS.filter((storm) =>
      this.ddbParser._chosen?.some((c) => c.label === storm.label),
    );
    return chosen.length > 0 ? chosen : MasterOfHell.HELLSTORMS;
  }

  hellstormActivity(storm: IHellstorm): IDDBActivityData {
    return {
      name: storm.label,
      activationType: "action",
      addItemConsume: true,
      rangeType: "ft",
      rangeValue: 150,
      data: {
        target: area("sphere", "50", {}, "enemy"),
        duration: durationPatch({ units: "minute", value: "1" }),
        save: {
          ability: [storm.ability],
          dc: _Illrigger.INTERDICT_DC,
        },
        damage: {
          onSave: "half",
          parts: storm.parts,
        },
        // built here rather than in the static table, which is evaluated while the enricher
        // modules load
        ...(storm.blindsWhileInside
          ? {
            behaviors: [
              DDBEnricherData.BehaviorHelper.applyEffect({ effects: DDBEnricherData.SRDEffects.condition("blinded") }),
            ],
          }
          : {}),
      },
    };
  }

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  override get activity(): IDDBActivityData {
    return this.hellstormActivity(this.hellstorms[0]);
  }

  /** The repeated save a burning creature makes at the end of each of its turns. */
  get burningSaveActivity(): IDDBAdditionalActivity {
    return {
      init: {
        name: MasterOfHell.BURNING_SAVE,
        type: DDBEnricherData.ACTIVITY_TYPES.SAVE,
      },
      build: {
        generateActivation: true,
        generateConsumption: false,
        generateTarget: true,
        generateSave: true,
        generateDamage: true,
        activationOverride: {
          type: "special",
          value: null,
          condition: "At the end of each of a burning creature's turns; a success ends Burning",
        },
        saveOverride: {
          ability: ["dex"],
          dc: _Illrigger.INTERDICT_DC,
        },
        onSave: "none",
        damageParts: [
          DDBEnricherData.basicDamagePart({ number: 1, denomination: 10, type: "fire" }),
          DDBEnricherData.basicDamagePart({ number: 1, denomination: 10, type: "necrotic" }),
        ],
      },
      overrides: {
        noConsumeTargets: true,
        noTemplate: true,
        targetType: "creature",
        targetCount: 1,
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const storms: IDDBAdditionalActivity[] = this.hellstorms.slice(1).map((storm) => ({
      init: {
        name: storm.label,
        type: DDBEnricherData.ACTIVITY_TYPES.SAVE,
      },
      build: {
        generateActivation: true,
        generateConsumption: true,
        generateRange: true,
        generateTarget: true,
        generateDuration: true,
        generateSave: true,
        generateDamage: true,
      },
      overrides: this.hellstormActivity(storm),
    }));
    const inferno = this.hellstorms.some((storm) => storm.label === "Inferno");
    return inferno ? [...storms, this.burningSaveActivity] : storms;
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return this.hellstorms.flatMap((storm): IDDBEffectHint[] => {
      if (!storm.effectName) return [];
      return [{
        name: storm.effectName,
        activityMatch: storm.label,
        statuses: storm.statuses,
        options: {
          durationSeconds: 60,
          ...(storm.description ? { description: storm.description } : {}),
        },
        midiChanges: storm.label === "Inferno"
          ? [
            DDBEnricherData.ChangeHelper.overTimeDamageChange({
              document: this.data,
              turn: "end",
              damage: "1d10[fire] + 1d10[necrotic]",
              damageType: "fire",
              saveAbility: "dex",
              saveRemove: true,
              saveDamage: "nodamage",
              dc: "8 + @prof + @abilities.cha.mod",
            }),
          ]
          : [],
      }];
    });
  }

}
