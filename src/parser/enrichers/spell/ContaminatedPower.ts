import DDBEnricherData from "../data/DDBEnricherData";

/**
 * The cast applies the benefits to the caster for the spell's minute. The extra damage is 1d12 per
 * contamination level gained, a Drakkenheim track with no dnd5e status, so the opt-in and the
 * damage activity roll one die (the level the cast gives) and the rest is added in the damage
 * dialog. The extra damage goes to one target, and a damage roll is shared by every target, so the
 * AC5e opt-in only appears for a single target and the Extra Damage activity covers area spells
 * (and midi, whose optional damage would also reach every target). The damage type swap stays text.
 */
export default class ContaminatedPower extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      targetType: "self",
      overrideTarget: true,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: {
          name: "Extra Damage",
          type: DDBEnricherData.ACTIVITY_TYPES.DAMAGE,
        },
        build: {
          generateDamage: true,
          generateConsumption: false,
          noSpellslot: true,
          noeffect: true,
          generateDuration: true,
          durationOverride: { units: "inst", concentration: false },
          generateActivation: true,
          activationOverride: {
            type: "special",
            value: 1,
            condition: "Once per turn when you deal damage with a spell: 1d12 for each contamination level you have gained",
          },
          generateTarget: true,
          targetOverride: {
            override: true,
            affects: { count: "1", type: "creature", choice: false, special: "" },
            template: {},
          },
          damageParts: [
            DDBEnricherData.basicDamagePart({
              number: 1,
              denomination: 12,
              type: "necrotic",
              scalingMode: "none",
              scalingNumber: null,
            }),
          ],
        },
        overrides: {
          noConsumeTargets: true,
          noSpellslot: true,
        },
      },
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Contaminated Power",
        activityMatch: "Cast",
        options: {
          expiry: null,
          description: "Spells can deal force, necrotic, psychic or radiant damage in place of acid, fire, cold, lightning or poison. Once per turn, 1d12 extra necrotic damage per contamination level gained to one target of a damaging spell. When a spell forces a save, gain one level of contamination to give one target Disadvantage on its first save against it.",
        },
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eChange(
            "bonus=1d12[necrotic]; oncePerTurn; optin; name=Contaminated Power; description=1d12 necrotic per contamination level gained, add the others by hand; isSpell && singleTarget",
            20,
            "flags.automated-conditions-5e.damage.bonus",
          ),
          DDBEnricherData.ChangeHelper.ac5eChange(
            "optin; name=Contaminated Power; description=Gain one level of contamination for Disadvantage on this first save against the spell; isSpell",
            20,
            "flags.automated-conditions-5e.grants.save.disadvantage",
          ),
        ],
      },
    ];
  }

}
