import DDBEnricherData from "../../data/DDBEnricherData";
import { durationPatch } from "../../data/ActivityShapes";

/**
 * Baleful Interdict is the Illrigger's seal pool (Baleful Interdict Seals
 * scale, short rest recovery). Placing a seal spends a use and applies a
 * stackable Interdict Seal effect to the target; burning seals deals the Seal
 * Damage scale (1d6, rising to 4d6 at 20th level) per seal burned (the player
 * removes stacks manually).
 */
export default class BalefulInterdict extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Place Seal",
      targetType: "creature",
      targetCount: 1,
      activationType: "special",
      activationCondition: "Once on your turn: on a weapon hit (no action) or as a Bonus Action",
      addItemConsume: true,
      rangeType: "ft",
      rangeValue: 30,
      data: {
        duration: durationPatch({ units: "minute", value: "1" }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: {
          name: "Move Seals",
          type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
        },
        build: {
          noeffect: false,
          generateActivation: true,
          generateTarget: true,
          generateUtility: true,
          activationOverride: {
            type: "bonus",
            value: 1,
            condition: "",
          },
        },
        overrides: {
          noConsumeTargets: true,
          targetType: "creature",
          rangeType: "ft",
          rangeValue: 30,
        },
      },
      {
        init: {
          name: "Burn Seal (Fire)",
          type: DDBEnricherData.ACTIVITY_TYPES.DAMAGE,
        },
        build: {
          noeffect: true,
          generateActivation: true,
          generateTarget: true,
          generateDamage: true,
          activationOverride: {
            type: "special",
            value: null,
            condition: "Burn any number of seals on the target; roll once per seal burned",
          },
          damageParts: [
            DDBEnricherData.basicDamagePart({
              customFormula: "@scale.illrigger.seal-damage",
              type: "fire",
            }),
          ],
          allowCritical: false,
        },
        overrides: {
          noConsumeTargets: true,
          targetType: "creature",
        },
      },
      {
        init: {
          name: "Burn Seal (Necrotic)",
          type: DDBEnricherData.ACTIVITY_TYPES.DAMAGE,
        },
        build: {
          noeffect: true,
          generateActivation: true,
          generateTarget: true,
          generateDamage: true,
          activationOverride: {
            type: "special",
            value: null,
            condition: "Burn any number of seals on the target; roll once per seal burned",
          },
          damageParts: [
            DDBEnricherData.basicDamagePart({
              customFormula: "@scale.illrigger.seal-damage",
              type: "necrotic",
            }),
          ],
          allowCritical: false,
        },
        overrides: {
          noConsumeTargets: true,
          targetType: "creature",
        },
      },
    ];
  }

  /**
   * Moloch's Interdiction grants Incontrovertible at 18th level: interdicted creatures have
   * disadvantage on Wisdom and Charisma saving throws, which the seal effect carries.
   */
  get hasIncontrovertible(): boolean {
    const illrigger = this.ddbParser?.ddbData?.character.classes.find((klass) => klass.definition.name === "Illrigger");
    return (illrigger?.level ?? 0) >= 18
      && this.hasClassFeature({ featureName: "Moloch's Interdiction", className: "Illrigger" });
  }

  override get effects(): IDDBEffectHint[] {
    const incontrovertible = this.hasIncontrovertible;
    return [
      {
        // stackable marker for seals on the target, applied by placing or
        // moving seals; stacks are removed manually when burned
        name: "Interdict Seal",
        activitiesMatch: ["Place Seal", "Move Seals"],
        daeStackable: "count",
        options: {
          durationSeconds: 60,
          ...(incontrovertible
            ? { description: "Incontrovertible: disadvantage on Wisdom and Charisma saving throws." }
            : {}),
        },
        changes: incontrovertible
          ? [
            DDBEnricherData.ChangeHelper.disadvantageAbilitySaveChange("wis"),
            DDBEnricherData.ChangeHelper.disadvantageAbilitySaveChange("cha"),
          ]
          : [],
      },
    ];
  }

  override get override(): IDDBOverrideData {
    return {
      data: {
        system: {
          uses: {
            spent: 0,
            max: "@scale.illrigger.seals",
            recovery: [{ period: "sr", type: "recoverAll" }],
          },
        },
      },
    };
  }

}
