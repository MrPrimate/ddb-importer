import { DICTIONARY } from "../../../../config/_module";
import DDBEnricherData from "../../data/DDBEnricherData";
import { damagePatch, enchantRestrictions } from "../../data/ActivityShapes";

export default class ImprovedBrutalStrike extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.DAMAGE;
  }

  override get activity(): IDDBActivityData {
    return {
      targetType: "creature",
      name: "Brutal Strike Damage",
      itemConsumeTargetName: "Brutal Strike",
      addItemConsume: true,
      data: {
        damage: damagePatch({
          parts: [DDBEnricherData.basicDamagePart({ customFormula: "@scale.brutal-strike.damage" })],
        }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: {
          name: "Staggering Blow",
          type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
        },
        build: {
          generateActivation: true,
          generateDamage: false,
        },
        overrides: {
          targetType: "creature",
        },
      },
      {
        init: {
          name: "Sundering Blow",
          type: DDBEnricherData.ACTIVITY_TYPES.ENCHANT,
        },
        build: {
          generateActivation: true,
          generateDamage: false,
        },
        overrides: {
          data: {
            restrictions: enchantRestrictions({ allowMagical: true }),
          },
        },
      },
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Staggered: Opportunity Attacks",
        options: {
          expiry: "sourceStart",
          description: `Can't make opportunity attacks.`,
        },
        activityMatch: "Staggering Blow",
      },
      {
        name: "Staggered: Saving Throws",
        changes: DICTIONARY.actor.abilities.map((ability) => DDBEnricherData.ChangeHelper.disadvantageAbilitySaveChange(ability.value)),
        options: {
          expiry: "sourceStart",
          description: `Disadvantage on next saving throw.`,
        },
        daeSpecialDurations: ["isSave"],
        activityMatch: "Staggering Blow",
      },
      {
        type: "enchant",
        name: `Sundering Blow Bonus`,
        options: {
          description: `A plus 5 bonus to hit the creature.`,
        },
        changes: [
          DDBEnricherData.ChangeHelper.addChange("5", 20, "activities[attack].attack.bonus"),
        ],
        activityMatch: "Sundering Blow",
      },
    ];
  }

}
