import DDBEnricherData from "../data/DDBEnricherData";

/**
 * The cast rolls the smite's damage on the hit, as the other smites, and it can crit. Broken
 * concentration and spells of 3rd level or lower ending are resolved by hand; each spell of 4th
 * level or higher gets a spellcasting ability check, as official 2014 Dispel Magic, whose DC
 * (10 + that spell's level) is set per spell.
 */
export default class SupernalSmite extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      allowCritical: true,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: { name: "Spell Check", type: DDBEnricherData.ACTIVITY_TYPES.CHECK },
        build: {
          generateDuration: true,
          durationOverride: { units: "inst", concentration: false },
          generateCheck: true,
          generateTarget: false,
          generateRange: false,
          generateConsumption: false,
          noSpellslot: true,
          generateActivation: true,
          activationOverride: {
            type: "special",
            value: 1,
            condition: "For each spell of 4th level or higher on the target: DC 10 + that spell's level",
          },
          checkOverride: { ability: "spellcasting", associated: [], dc: { calculation: "", formula: "" } },
        },
        overrides: { noeffect: true, noTemplate: true, noSpellslot: true },
      },
    ];
  }

}
