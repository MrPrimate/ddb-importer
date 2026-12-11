import DDBEnricherData from "../data/DDBEnricherData";
import { itemHeal, itemProperty, setItemCastDetails, setItemCastUses, weaponRange } from "./_ItemActivities";
import { actionActivation, instantDuration, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Weapon of the Sun and Moon (every weapon of the family): its daytime Eclipse Power casts Darkness
 * as a 60-foot-radius sphere, once per dawn, and its nighttime one Daylight, once per dusk. The item
 * parse gives both casts the first reset the text names. It keeps the Lunar Weapon's extra 1d8
 * radiant on a hit at night and the Solar Amulet's 3 extra hit points whenever you regain hit points
 * from a spell or magical effect. A weapon whose base has abilities of its own (the Fan's Deflect)
 * resolves to its own enricher, which extends the base and adds these through the statics.
 */
export default class WeaponOfTheSunAndMoon extends DDBEnricherData {

  static OVERRIDE: IDDBOverrideData = { retainActivityUseSpent: true };

  /**
   * The Lunar Weapon and Solar Amulet properties every weapon of the family carries.
   * @param {DDBEnricherData} enricher the enricher for the weapon
   * @returns {IDDBAdditionalActivity[]} the two property activities
   */
  static properties(enricher: DDBEnricherData): IDDBAdditionalActivity[] {
    return [
      itemProperty("Lunar Weapon", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        damageParts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 8, types: ["radiant"] })],
        condition: "At night, when you hit with an attack using this weapon",
        range: weaponRange(enricher),
        noeffect: true,
        data: { duration: instantDuration() },
      }),
      itemHeal("Solar Amulet", DDBEnricherData.basicDamagePart({ customFormula: "3", types: ["healing"] }), {
        condition: "Whenever you regain hit points from a spell or magical effect",
        selfTarget: true,
        data: { duration: instantDuration() },
      }),
    ];
  }

  /**
   * The Eclipse Power casts: Darkness once per dawn as a 60-foot sphere by day, Daylight once per
   * dusk by night.
   * @param {object} data the item document data
   */
  static eclipseCasts(data: { system?: { activities?: Record<string, I5eActivity> } }): void {
    setItemCastUses(data, { limited: ["Darkness"], period: "dawn" });
    setItemCastUses(data, { limited: ["Daylight"], period: "dusk" });
    setItemCastDetails(data, {
      Darkness: {
        activation: actionActivation("During the day"),
        target: targetPatch({
          type: "",
          count: "",
          choice: false,
          special: "",
          template: templatePatch({ count: "", contiguous: false, type: "sphere", size: "60", width: "", height: "", units: "ft" }),
          prompt: true,
        }),
      },
      Daylight: { activation: actionActivation("During the night") },
    });
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return WeaponOfTheSunAndMoon.properties(this);
  }

  override get override(): IDDBOverrideData {
    return WeaponOfTheSunAndMoon.OVERRIDE;
  }

  override async cleanup(): Promise<void> {
    WeaponOfTheSunAndMoon.eclipseCasts(this.data);
  }

}
