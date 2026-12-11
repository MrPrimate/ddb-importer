import { DICTIONARY } from "../../../config/_module";
import Generic from "./Generic";
import { activityRoll, rangePatch, rollPatch, targetPatch } from "../data/ActivityShapes";

/**
 * Dragonlance Adept of the White Robes. The 2nd-level spell is DDB's grant. Protective Ward is DDB's
 * action, routed here by name: a reaction that spends a spell slot to reduce the damage a creature
 * within 30 feet takes by one d6 per slot level plus your spellcasting modifier. dnd5e has no damage
 * reduction to apply, so, as Backlash, the reduction is a roll on the card; the slot level picked in
 * the use dialog is `@scaling`. The modifier is the ability chosen for Initiate of High Sorcery,
 * which DDB stamps on this feat's granted spell; without it, the character's spellcasting ability.
 * dnd5e's spell slot consumption cannot reach Pact Magic slots, so, as Arcane Skill, a character
 * with Pact Magic gets a second activity spending one, rolling d6s for the pact slot's level.
 * Extends Generic so DDB's action-matched activities still build on the feat.
 */
export default class AdeptOfTheWhiteRobes extends Generic {

  static PROTECTIVE_WARD = "Adept of the White Robes: Protective Ward";

  static CONDITION = "You or a creature you can see within 30 feet takes damage";

  get #modifier(): string {
    const definition = this.ddbParser.ddbDefinition;
    const componentId = definition && "componentId" in definition ? definition.componentId : null;
    const spell = this.ddbParser.ddbData?.character?.spells?.feat
      ?.find((s) => s.componentId === componentId && s.spellCastingAbilityId);
    const ability = DICTIONARY.actor.abilities.find((stat) => stat.id === spell?.spellCastingAbilityId)?.value;
    return ability ? `@abilities.${ability}.mod` : "@attributes.spell.mod";
  }

  get isWard(): boolean {
    return this.name === AdeptOfTheWhiteRobes.PROTECTIVE_WARD;
  }

  // Generic builds DDB's action-matched activities; the Pact Magic ward adds to them
  override get addToDefaultAdditionalActivities(): boolean {
    return this.isWard;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (!this.isWard || !this.hasClassFeature({ featureName: "Pact Magic" })) return [];
    return [
      {
        init: {
          name: "Protective Ward (Pact Magic)",
          type: Generic.ACTIVITY_TYPES.UTILITY,
        },
        build: {
          generateConsumption: true,
          generateActivation: true,
          generateTarget: true,
          generateRange: true,
          generateRoll: true,
          rollOverride: activityRoll({ formula: `(@spells.pact.level)d6 + ${this.#modifier}`, name: "Damage Reduction" }),
          activationOverride: { type: "reaction", value: 1, condition: AdeptOfTheWhiteRobes.CONDITION },
          consumptionOverride: {
            targets: [
              { type: "attribute", target: "spells.pact.value", value: "1", scaling: { mode: "", formula: "" } },
            ],
            scaling: { allowed: false, max: "" },
          },
          targetOverride: targetPatch({ type: "creature", count: "1" }),
          rangeOverride: rangePatch({ units: "ft", value: "30" }),
        },
        overrides: {
          noTemplate: true,
        },
      },
    ];
  }

  override get activity(): IDDBActivityData | null {
    if (!this.isWard) return null;
    return {
      name: AdeptOfTheWhiteRobes.PROTECTIVE_WARD,
      activationType: "reaction",
      activationCondition: AdeptOfTheWhiteRobes.CONDITION,
      targetType: "creature",
      noConsumeTargets: true,
      addSpellSlotConsume: true,
      spellSlotConsumeTarget: "1",
      spellSlotConsumeValue: "1",
      addSpellSlotScalingMode: "level",
      addConsumptionScalingMax: "9",
      data: {
        range: rangePatch({ units: "ft", value: "30" }),
        roll: rollPatch({ formula: `(@scaling)d6 + ${this.#modifier}`, name: "Damage Reduction" }),
      },
    };
  }

}
