import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { itemProperty, setItemCastDetails } from "./_ItemActivities";
import { durationPatch, instantDuration, targetPatch } from "../data/ActivityShapes";

/**
 * Enzymatic Gastrostaff (The Griffon's Saddlebag: Book Two): acid resistance while held and an extra
 * 1d4 acid on a hit (DDB's). Once per dawn an action touches a Medium or smaller willing creature to
 * cast enlarge/reduce on it, Enlarge only, with no concentration. While enlarged it deals double
 * damage to objects and structures and gains 1d6 + 4 temporary hit points at the start of each of
 * its turns; the effect ends early at 0 hit points, and when it ends the creature gains 1 level of
 * Exhaustion, raised on its sheet.
 */
export default class EnzymaticGastrostaff extends WeaponProperties {

  static GROWTH = "Enlarged: Temporary Hit Points";
  static ENDS = "Enlargement Ends";

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const enlarged = { value: null, units: "spec" as TDistanceUnit, special: "The creature enlarged by the staff" };
    const growth = itemProperty(EnzymaticGastrostaff.GROWTH, DDBEnricherData.ACTIVITY_TYPES.HEAL, {
      condition: "At the start of each of the enlarged creature's turns",
      range: enlarged,
      noeffect: true,
      data: { duration: instantDuration() },
    });
    return [
      {
        ...growth,
        build: {
          ...growth.build,
          generateHealing: true,
          healingPart: DDBEnricherData.basicDamagePart({ number: 1, denomination: 6, bonus: "4", types: ["temphp"] }),
        },
      },
      itemProperty(EnzymaticGastrostaff.ENDS, DDBEnricherData.ACTIVITY_TYPES.UTILITY, {
        condition: "When the staff's enlargement ends, including early when the creature drops to 0 hit points: it gains 1 level of Exhaustion (raise its Exhaustion level by 1 on its sheet)",
        range: enlarged,
        // dnd5e reads the level from its own Exhaustion condition, which an applied status effect isn't
        noeffect: true,
        data: { duration: instantDuration() },
      }),
    ];
  }

  override async cleanup(): Promise<void> {
    setItemCastDetails(this.data, {
      "Enlarge/Reduce": {
        activation: {
          type: "action",
          value: 1,
          condition: "Touch a Medium or smaller willing creature with the staff: Enlarge only, with no concentration. While enlarged it deals double damage to objects and structures and gains 1d6 + 4 temporary hit points at the start of each of its turns; it ends early at 0 hit points, and then the creature gains 1 level of Exhaustion",
        },
        range: { value: "", units: "touch" },
        duration: durationPatch({ units: "minute", value: "1", special: "", concentration: false }),
        target: targetPatch({
          type: "creature",
          count: "1",
          choice: false,
          special: "A Medium or smaller willing creature",
          template: { count: "", contiguous: false, type: "", size: "", units: "ft" },
        }) as Omit<I5eActivityTarget, "override">,
        ignoreProperties: ["concentration"],
      },
    });
  }

}
