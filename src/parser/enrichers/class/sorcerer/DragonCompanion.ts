import DDBEnricherData from "../../data/DDBEnricherData";
import { castSpellPatch, durationPatch } from "../../data/ActivityShapes";

/**
 * Draconic Sorcery (2024) level 18: Summon Dragon can be cast without a Material component, and
 * once per Long Rest without a spell slot. The free cast is this activity; DDB only attaches the
 * slot-less copy of the spell, which FEATURE_SPELLS_IGNORE drops. The no-Concentration,
 * 1 minute casting is a second free cast, as in the PHB.
 */
export default class DragonCompanion extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.CAST;
  }

  override get activity(): IDDBActivityData {
    return {
      addSpellUuid: "Summon Dragon",
      addItemConsume: true,
      noSpellslot: true,
      data: {
        spell: castSpellPatch({ properties: ["material"], spellbook: true }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: {
          name: "Summon Dragon (No Concentration)",
          type: DDBEnricherData.ACTIVITY_TYPES.CAST,
        },
        build: {
          generateSpell: true,
          generateConsumption: false,
        },
        overrides: {
          addSpellUuid: "Summon Dragon",
          addItemConsume: true,
          noSpellslot: true,
          data: {
            duration: durationPatch({ units: "minute", value: "1", concentration: false, override: true }),
            spell: castSpellPatch({
              spellbook: false,
              // dnd5e 6.0 keeps a cast spell's concentration under a duration override
              properties: ["material", "concentration"],
            }),
          },
        },
      },
    ];
  }

  override get override(): IDDBOverrideData {
    return {
      uses: this._getSpellUsesWithSpent({
        type: "class",
        name: "Dragon Companion",
        max: "1",
        period: "lr",
      }),
    };
  }

}
