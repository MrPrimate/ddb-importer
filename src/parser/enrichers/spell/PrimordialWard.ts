import DDBEnricherData from "../data/DDBEnricherData";

const ELEMENTS = ["Acid", "Cold", "Fire", "Lightning", "Thunder"];

/**
 * The cast gives resistance to the five elements. The reaction offers one immunity effect per
 * element, lasting until the end of the caster's next turn. dnd5e only ties an applied effect to
 * the concentration its own use began, so the reaction keeps the spell's concentration: using it
 * replaces the cast's concentration, which removes the resistances as the spell says, and the
 * immunity then ends with concentration too. Ending the spell when the immunity runs out is left
 * to the caster.
 */
export default class PrimordialWard extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: {
          name: "Elemental Immunity",
          type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
        },
        build: {
          generateConsumption: false,
          noSpellslot: true,
          generateTarget: true,
        },
        overrides: {
          targetType: "self",
          activationType: "reaction",
          activationCondition: "You take acid, cold, fire, lightning, or thunder damage",
          midiDamageReaction: true,
          // five alternative immunities; Midi applies only the one picked
          data: { midiProperties: { chooseEffects: true } },
        },
      },
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Primordial Ward: Resistance",
        activityMatch: "Cast",
        changes: ELEMENTS.map((element) => DDBEnricherData.ChangeHelper.damageResistanceChange(element)),
        // the spell's duration, stated so the immunity's "end of your next turn" is not parsed onto it
        options: { durationSeconds: 60 },
      },
      ...ELEMENTS.map((element): IDDBEffectHint => ({
        name: `Primordial Ward: ${element} Immunity`,
        activityMatch: "Elemental Immunity",
        changes: [DDBEnricherData.ChangeHelper.damageImmunityChange(element)],
        options: {
          expiry: "targetEnd",
          durationSeconds: null,
          description: `Immune to ${element.toLowerCase()} damage until the end of your next turn, when the spell ends.`,
        },
      })),
    ];
  }

}
