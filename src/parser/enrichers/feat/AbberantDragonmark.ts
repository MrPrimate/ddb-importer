import Generic from "./Generic";
import DDBEnricherData from "../data/DDBEnricherData";
import DDBDataUtils from "../../lib/DDBDataUtils";

/**
 * Aberrant Dragonmark. The 2014 Eberron feat spends Hit Dice for temporary hit points; the 2024
 * Forge of the Artificer printing instead adds Aberrant Fortitude (a d4 reaction bonus to a
 * failed Constitution save, once per long rest) and Aberrant Surge (spend the feat's use and a
 * Hit Die when casting its level 1 spell to deal force damage equal to the die). As the official
 * item, Aberrant Fortitude rolls the feat's `die` scale, which Greater Aberrant Mark raises to a
 * d6; that feat also returns the use on a Short Rest.
 */
export default class AbberantDragonmark extends Generic {

  get hasGreaterMark(): boolean {
    // a munch reads the mule's feats, which must not shape the compendium copy
    if (this.ddbParser.isMuncher) return false;
    const feats = this.ddbParser.ddbData?.character?.feats ?? [];
    return feats.some((feat) => feat.definition?.name === "Greater Aberrant Mark");
  }

  // the 2024 DDB action duplicates Aberrant Fortitude, which the main activity already builds
  override get useDefaultAdditionalActivities(): boolean {
    return !this.is2024;
  }

  override get type(): IDDBActivityType | null {
    return this.is2024 ? DDBEnricherData.ACTIVITY_TYPES.UTILITY : null;
  }

  override get activity(): IDDBActivityData | null {
    if (!this.is2024) return null;
    return {
      name: "Aberrant Fortitude",
      activationType: "reaction",
      activationCondition: "When you fail a Constitution saving throw, add the roll to it",
      targetType: "self",
      rangeSelf: true,
      addItemConsume: true,
      data: {
        roll: {
          // the identifier _GreaterMarkOf derives for its upgrade
          formula: `@scale.${DDBDataUtils.classIdentifierName(this.ddbParser?.originalName ?? this.name)}.die`,
          name: "Bonus to Save",
          prompt: false,
          visible: true,
        },
      },
    };
  }

  override get override(): IDDBOverrideData | null {
    if (!this.is2024) return null;
    return {
      uses: this._getUsesWithSpent({
        type: "feat",
        name: this.ddbParser.originalName,
        max: "1",
        period: this.hasGreaterMark ? "sr" : "lr",
      }),
    };
  }

  override get additionalAdvancements(): I5eAdvancement[] {
    if (!this.is2024) return [];
    return [
      DDBEnricherData.AdvancementBuilder.buildDiceScale({
        name: "Aberrant Fortitude",
        identifier: "die",
        hint: "A scale value for Aberrant Fortitude which can be updated by its Greater Mark feat.",
        scale: { 0: { number: 1, faces: 4 } },
      }),
    ];
  }

  get surgeActivities(): IDDBAdditionalActivity[] {
    return [
      // the die actually spent: a "largest" spend falls back to a smaller die once the largest run out
      { label: "Largest Hit Die", target: "largest", formula: "@consumed.hd" },
      { label: "Smallest Hit Die", target: "smallest", formula: "@consumed.hd" },
    ].map((surge) => ({
      init: {
        name: `Aberrant Surge (${surge.label})`,
        type: DDBEnricherData.ACTIVITY_TYPES.DAMAGE,
      },
      build: {
        generateDamage: true,
        generateActivation: true,
        generateRange: true,
        generateTarget: true,
        generateConsumption: true,
        activationOverride: {
          type: "special",
          value: null,
          condition: "When you cast the level 1 spell from this feat, expend a Hit Die",
        },
        targetOverride: {
          affects: {
            count: "1",
            type: "creature",
            choice: false,
            special: "",
          },
        },
        damageParts: [
          DDBEnricherData.basicDamagePart({
            customFormula: surge.formula,
            types: ["force"],
          }),
        ],
      },
      overrides: {
        rangeType: "ft",
        rangeValue: 30,
        addItemConsume: true,
        additionalConsumptionTargets: [
          { type: "hitDice", target: surge.target, value: 1 },
        ],
      },
    }));
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.is2024) return this.surgeActivities;
    const characterClasses = this.ddbParser.isMuncher
      ? undefined
      : this.ddbParser.ddbCharacter?.source?.ddb?.character.classes;
    const hd = characterClasses
      ? characterClasses.map((klass) => klass.definition.hitDice)
      : [4, 6, 8, 10, 12];
    const activities = hd.map((die) => {
      return {
        init: {
          name: `Aberrant Surge: Spend HD (d${die})`,
          type: DDBEnricherData.ACTIVITY_TYPES.HEAL,
        },
        build: {
          generateDamage: false,
          generateHealing: true,
          generateRange: true,
          generateConsumption: true,
          healingPart: Generic.basicDamagePart({
            number: 1,
            denomination: die,
            type: "temphp",
          }),
          consumptionOverride: {
            spellSlot: false,
            scaling: {
              allowed: false,
            },
            targets: [
              {
                type: "hitDice",
                target: `d${die}`,
                value: 1,
                scaling: {
                  mode: "amount",
                  formula: "1",
                },
              },
            ],
          },
        },
      };
    });

    return activities;
  }

  override get addToDefaultAdditionalActivities(): boolean {
    return true;
  }
}
