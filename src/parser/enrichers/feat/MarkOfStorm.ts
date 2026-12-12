import DDBEnricherData from "../data/DDBEnricherData";
import { castSpellPatch, limitedUses } from "../data/ActivityShapes";

/**
 * Dragonmark. Gust of Wind becomes castable once per long rest from the mark
 * itself, from 3rd level. Greater Mark of Storm's Improved Storm cast, which its enchantment adds
 * to the Gust of Wind spell, spends this same use.
 */
export default class MarkOfStorm extends DDBEnricherData {

  override get useDefaultAdditionalActivities(): boolean {
    return true;
  }

  override get addToDefaultAdditionalActivities(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: {
          name: "Gust of Wind",
          type: DDBEnricherData.ACTIVITY_TYPES.CAST,
        },
        build: {
          generateConsumption: false,
          generateSpell: true,
        },
        overrides: {
          addItemConsume: true,
          addSpellUuid: "Gust of Wind",
          data: {
            visibility: {
              level: {
                min: 3,
                max: null,
              },
            },
            spell: castSpellPatch({ spellbook: true }),
          },
        },
      },
    ];
  }

  override get override(): IDDBOverrideData {
    return {
      uses: limitedUses({
        max: "1",
        spent: null,
        period: "lr",
      }),
    };
  }

}
