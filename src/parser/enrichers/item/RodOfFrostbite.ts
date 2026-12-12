import DDBEnricherData from "../data/DDBEnricherData";
import { itemProperty, setItemCastUses } from "./_ItemActivities";
import { activityDuration, damagePatch, instantDuration, specialRange } from "../data/ActivityShapes";

/**
 * Rod of Frostbite (Northlands Worldbook), 5 charges (1d4 + 1 at dawn). Withering Cold (1 charge): a
 * creature you can see within 60 feet makes a DC 15 Constitution save or, for 1 minute, takes an
 * extra 2d6 Necrotic whenever it takes Cold damage (Withering Cold Damage), repeating the save at the
 * end of each of its turns. The parse dealt the 2d6 on the failed save itself. Ray of Frost is at
 * will.
 */
export default class RodOfFrostbite extends DDBEnricherData {

  static RAY = "Withering Cold";

  override get activity(): IDDBActivityData {
    return {
      name: RodOfFrostbite.RAY,
      data: {
        damage: damagePatch({ onSave: "none", includeBase: false, parts: [] }),
        duration: activityDuration({ units: "minute", value: "1" }),
      } as Partial<I5eActivity>,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemProperty("Withering Cold Damage", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        condition: "A creature under Withering Cold takes Cold damage",
        damageParts: [DDBEnricherData.basicDamagePart({ number: 2, denomination: 6, type: "necrotic" })],
        range: specialRange("The withered creature"),
        noeffect: true,
        data: { duration: instantDuration() } as Partial<I5eActivity>,
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [{
      name: "Withering Cold",
      activityMatch: RodOfFrostbite.RAY,
      options: {
        transfer: false,
        durationSeconds: 60,
        description: "For 1 minute, whenever this creature takes Cold damage it takes an extra 2d6 Necrotic damage. It repeats the DC 15 Constitution save at the end of each of its turns, ending the effect on a success.",
      },
    }];
  }

  override async cleanup(): Promise<void> {
    setItemCastUses(this.data, { unlimited: ["Ray of Frost"] });
  }

}
