import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { itemProperty } from "./_ItemActivities";
import { damagePatch, instantDuration, specialRange } from "../data/ActivityShapes";

/**
 * Protoceratops Quillbow (Dr Dhrolin's Dictionary of Dinosaurs), every crossbow record and DDB's
 * root: when a creature is hit, each creature within 5 feet of it takes 1d4 Piercing damage. DDB
 * added the 1d4 to the hit itself; it is Spine Burst, a damage activity on the other creatures.
 */
export default class ProtoceratopsQuillbow extends WeaponProperties {

  override get activity(): IDDBActivityData {
    return { noeffect: true, data: { damage: damagePatch({ includeBase: true, parts: [] }) } as Partial<I5eActivity> };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemProperty("Spine Burst", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        damageParts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 4, types: ["piercing"] })],
        condition: "A creature is hit by an attack with this weapon: each creature within 5 feet of it",
        targetCount: "",
        range: specialRange("Within 5 feet of the creature hit"),
        noeffect: true,
        data: { duration: instantDuration() } as Partial<I5eActivity>,
      }),
    ];
  }

}
