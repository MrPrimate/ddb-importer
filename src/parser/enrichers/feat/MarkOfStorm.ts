import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Dragonmark. Gust of Wind becomes castable once per long rest from the mark
 * itself, from 3rd level. With Greater Mark of Storm that free cast moves to the granted Gust of
 * Wind's "Cast (Improved Storm)" (GustOfWind), which carries the Fly Speed, so the mark builds
 * neither the cast nor its use and the character keeps one free cast.
 */
export default class MarkOfStorm extends DDBEnricherData {

  get hasGreaterMark(): boolean {
    // a munch reads the mule's feats, which must not shape the compendium copy
    if (this.ddbParser.isMuncher) return false;
    const feats = this.ddbParser.ddbData?.character?.feats ?? [];
    return feats.some((feat) => feat.definition?.name === "Greater Mark of Storm");
  }

  override get useDefaultAdditionalActivities(): boolean {
    return true;
  }

  override get addToDefaultAdditionalActivities(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.hasGreaterMark) return [];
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
            spell: {
              spellbook: true,
            },
          },
        },
      },
    ];
  }

  override get override(): IDDBOverrideData | null {
    if (this.hasGreaterMark) return null;
    return {
      uses: {
        spent: null,
        max: "1",
        recovery: [{ period: "lr", type: "recoverAll" }],
      },
    };
  }

}
