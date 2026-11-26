import DDBEnricherData from "../data/DDBEnricherData";

/**
 * One activity per form, each spending the slot and applying that form's effect to the caster.
 * dnd5e's per-ability attack and save roll modes cover the advantages natively, and the Primal
 * Beast's extra force damage rides the melee weapon damage bonus, as Divine Favor. The Great Tree
 * is a heal for its 10 temporary hit points. Its difficult terrain for enemies within 15 feet is
 * left to the table.
 */
export default class GuardianOfNature extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Primal Beast",
      targetType: "self",
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: { name: "Great Tree", type: DDBEnricherData.ACTIVITY_TYPES.HEAL },
        build: {
          generateHealing: true,
          generateTarget: true,
          healingPart: DDBEnricherData.basicDamagePart({ bonus: "10", type: "temphp", scalingMode: "none" }),
        },
        overrides: {
          targetType: "self",
        },
      },
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const { ChangeHelper } = DDBEnricherData;
    return [
      {
        name: "Guardian of Nature: Primal Beast",
        activityMatch: "Primal Beast",
        changes: [
          ChangeHelper.addChange("10", 20, "system.attributes.movement.speeds.walk"),
          ChangeHelper.upgradeChange("120", 20, "system.attributes.senses.ranges.darkvision"),
          ChangeHelper.advantageAbilityAttackChange("str"),
          ChangeHelper.unsignedAddChange("1d6[force]", 0, "system.rolls.damage.mwak.bonus"),
        ],
      },
      {
        name: "Guardian of Nature: Great Tree",
        activityMatch: "Great Tree",
        changes: [
          ChangeHelper.advantageAbilitySaveChange("con"),
          ChangeHelper.advantageAbilityAttackChange("dex"),
          ChangeHelper.advantageAbilityAttackChange("wis"),
        ],
        options: {
          description: "While you are on the ground, the ground within 15 feet of you is difficult terrain for your enemies.",
        },
      },
    ];
  }

}
