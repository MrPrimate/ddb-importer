import DDBEnricherData from "../data/DDBEnricherData";
import Generic from "./Generic";
import { activityConsumption, damagePatch, hitDiceTarget, rangePatch, specialActivation } from "../data/ActivityShapes";

/**
 * Dragonlance Adept of the Black Robes. The 2nd-level spell is DDB's grant. Life Channel is DDB's
 * action, routed here by name: when a creature fails a save against your damaging spell, you spend
 * Hit Dice equal to the spell's level and it takes their total as extra damage. As Necromancy
 * Adept's Life Manipulation, there is one activity per hit die size; the scaling prompt is the
 * number of dice (the spell's level) and the damage is the dice spent (`@consumed.hd`), typed as
 * the spell's damage from a dropdown of every type.
 * Extends Generic so DDB's action-matched activities still build on the feat.
 */
export default class AdeptOfTheBlackRobes extends Generic {

  static LIFE_CHANNEL = "Adept of the Black Robes: Life Channel";

  static ACTIVATION_CONDITION = "A creature within 60 feet fails a save against your damaging spell; spend Hit Dice equal to the spell's level";

  get isLifeChannel(): boolean {
    return this.name === AdeptOfTheBlackRobes.LIFE_CHANNEL;
  }

  static hitDiceConsumption(size: "smallest" | "largest"): I5eConsumptionTarget[] {
    return [hitDiceTarget(size, "1", { scalingMode: "amount" })];
  }

  static damagePart(): I5eDamagePart {
    return DDBEnricherData.basicDamagePart({
      customFormula: "@consumed.hd",
      types: DDBEnricherData.allDamageTypes(),
      scalingMode: "none",
    });
  }

  override get type(): IDDBActivityType | null {
    return this.isLifeChannel ? DDBEnricherData.ACTIVITY_TYPES.DAMAGE : null;
  }

  override get activity(): IDDBActivityData | null {
    if (!this.isLifeChannel) return null;
    return {
      name: "Life Channel (Smallest Hit Die)",
      type: DDBEnricherData.ACTIVITY_TYPES.DAMAGE,
      activationType: "special",
      activationCondition: AdeptOfTheBlackRobes.ACTIVATION_CONDITION,
      targetType: "creature",
      noConsumeTargets: true,
      additionalConsumptionTargets: AdeptOfTheBlackRobes.hitDiceConsumption("smallest"),
      addConsumptionScalingMax: "9",
      noTemplate: true,
      data: {
        range: rangePatch({ units: "ft", value: "60" }),
        damage: damagePatch({ parts: [AdeptOfTheBlackRobes.damagePart()] }),
      },
    };
  }

  // Generic builds DDB's action-matched activities; the largest hit die activity adds to them
  override get addToDefaultAdditionalActivities(): boolean {
    return this.isLifeChannel;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (!this.isLifeChannel) return [];
    return [
      {
        init: {
          name: "Life Channel (Largest Hit Die)",
          type: DDBEnricherData.ACTIVITY_TYPES.DAMAGE,
        },
        build: {
          generateDamage: true,
          generateActivation: true,
          generateConsumption: true,
          generateTarget: true,
          generateRange: true,
          activationOverride: specialActivation(AdeptOfTheBlackRobes.ACTIVATION_CONDITION),
          damageParts: [AdeptOfTheBlackRobes.damagePart()],
          consumptionOverride: activityConsumption({
            targets: AdeptOfTheBlackRobes.hitDiceConsumption("largest"),
            scaling: "9",
          }),
          rangeOverride: rangePatch({ units: "ft", value: "60" }),
        },
        overrides: {
          targetType: "creature",
          noTemplate: true,
        },
      },
    ];
  }

}
