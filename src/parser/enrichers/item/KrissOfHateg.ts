import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { itemProperty } from "./_ItemActivities";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Kriss of Hateg (Dr Dhrolin's Dictionary of Dinosaurs; DDB's record is "Kriss of Haţeg"): DDB's +3
 * stands. A creature hit makes a Constitution save (DC 8 + your Proficiency Bonus) or is reduced by
 * one size and deals 1d4 less damage with its attacks for 1 minute; while reduced it can't be
 * reduced again. The size change is a one-step subtraction on the size trait, as Enlarge/Reduce
 * does.
 */
export default class KrissOfHateg extends WeaponProperties {

  static SHRINK = "Shrinking Cut";

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemProperty(KrissOfHateg.SHRINK, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        save: { ability: ["con"], formula: "8 + @prof" },
        condition: "A creature hit by an attack with this weapon, unless it is already reduced",
        range: { value: null, units: "spec", special: "The creature hit" },
        data: { duration: activityDuration({ units: "minute", value: "1" }) } as Partial<I5eActivity>,
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [{
      name: "Shrunk by the Kriss",
      activityMatch: KrissOfHateg.SHRINK,
      options: {
        transfer: false,
        durationSeconds: 60,
        description: "Reduced by one size category, and the damage of its attacks is reduced by 1d4. It can't be reduced in size again by another attack or similar spell or effect while reduced.",
      },
      changes: [
        helper.subtractChange("1", 20, "system.traits.size"),
        ...["mwak", "rwak", "msak", "rsak"].map((type) => helper.unsignedAddChange("-1d4", 20, `system.rolls.damage.${type}.bonus`)),
      ],
    }];
  }

}
