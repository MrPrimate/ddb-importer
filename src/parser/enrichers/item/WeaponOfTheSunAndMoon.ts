import DDBEnricherData from "../data/DDBEnricherData";
import { itemProperty, setItemCastDetails, setItemCastUses, weaponRange } from "./_ItemActivities";

/**
 * Weapon of the Sun and Moon (every weapon of the family): its daytime Eclipse Power casts Darkness
 * as a 60-foot-radius sphere, once per dawn, and its nighttime one Daylight, once per dusk. The item
 * parse gives both casts the first reset the text names. It keeps the Lunar Weapon's extra 1d8
 * radiant on a hit at night and the Solar Amulet's 3 extra hit points whenever you regain hit points
 * from a spell or magical effect.
 */
export default class WeaponOfTheSunAndMoon extends DDBEnricherData {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const solar = itemProperty("Solar Amulet", DDBEnricherData.ACTIVITY_TYPES.HEAL, {
      condition: "Whenever you regain hit points from a spell or magical effect",
      selfTarget: true,
      noeffect: true,
      data: { duration: { value: "", units: "inst", special: "", override: true } },
    });
    return [
      itemProperty("Lunar Weapon", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        damageParts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 8, types: ["radiant"] })],
        condition: "At night, when you hit with an attack using this weapon",
        range: weaponRange(this),
        noeffect: true,
        data: { duration: { value: "", units: "inst", special: "", override: true } },
      }),
      {
        ...solar,
        build: {
          ...solar.build,
          generateHealing: true,
          healingPart: DDBEnricherData.basicDamagePart({ customFormula: "3", types: ["healing"] }),
        },
      },
    ];
  }

  override get override(): IDDBOverrideData {
    return { retainActivityUseSpent: true };
  }

  override async cleanup(): Promise<void> {
    setItemCastUses(this.data, { limited: ["Darkness"], period: "dawn" });
    setItemCastUses(this.data, { limited: ["Daylight"], period: "dusk" });
    setItemCastDetails(this.data, {
      Darkness: {
        activation: { type: "action", value: 1, condition: "During the day" },
        target: {
          affects: { type: "", count: "", choice: false, special: "" },
          template: { count: "", contiguous: false, type: "sphere", size: "60", width: "", height: "", units: "ft" },
          prompt: true,
        },
      },
      Daylight: { activation: { type: "action", value: 1, condition: "During the night" } },
    });
  }

}
