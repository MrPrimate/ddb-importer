import DDBEnricherData from "../data/DDBEnricherData";
import { durationPatch } from "../data/ActivityShapes";

/**
 * Six 5-foot-diameter pillars, two more per slot above 6th. A creature that fails the Dexterity
 * save is lifted; the damage and Restrained only follow when a ceiling stops the pillar, which is
 * the table's call, so a success takes nothing. The restrained creature escapes with a Strength or
 * Dexterity check of its choice, one check activity each because dnd5e gives a check activity one
 * button per ability.
 */
export default class BonesOfTheEarth extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      data: {
        damage: {
          onSave: "none",
        },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      { ability: "str", name: "Strength" },
      { ability: "dex", name: "Dexterity" },
    ].map(({ ability, name }): IDDBAdditionalActivity => ({
      init: { name: `Escape Check (${name})`, type: DDBEnricherData.ACTIVITY_TYPES.CHECK },
      build: {
        generateDuration: true,
        durationOverride: durationPatch({ units: "inst", concentration: false }),
        generateCheck: true,
        generateTarget: false,
        generateRange: false,
        generateConsumption: false,
        noSpellslot: true,
        checkOverride: {
          ability,
          associated: [],
          dc: { calculation: "spellcasting", formula: "" },
        },
      },
      overrides: { noeffect: true, noTemplate: true, activationType: "action" },
    }));
  }

  override get override(): IDDBOverrideData {
    return {
      data: {
        "system.target.template": {
          count: "2 * @item.level - 6",
          size: "2.5",
        },
      },
    };
  }

}
