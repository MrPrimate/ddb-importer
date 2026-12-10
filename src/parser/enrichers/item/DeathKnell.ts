import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { itemProperty } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Death Knell (The Griffon's Saddlebag: Book One): a +2 halberd (DDB's bonus). Once per turn, reducing a
 * Small or larger creature to 0 HP with it tolls: each enemy within 15 feet of the target that is
 * missing hit points makes a DC 15 Wisdom save, 1d8 psychic, half on a success (Knell, in place of the
 * parse's action save).
 */
export default class DeathKnell extends WeaponProperties {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.stopDefaultActivity) return [];
    const knell = itemProperty("Knell", DDBEnricherData.ACTIVITY_TYPES.SAVE, {
      save: { ability: ["wis"], formula: "15" },
      damageParts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 8, type: "psychic" })],
      onSave: "half",
      condition: "Once per turn, when you reduce a Small or larger creature to 0 Hit Points with the halberd: each enemy within 15 feet of it that is missing any Hit Points",
      template: { count: "", contiguous: false, type: "radius", size: "15", width: "", height: "", units: "ft" },
      range: { value: null, units: "spec", special: "Centered on the creature you dropped" },
      noeffect: true,
      data: {
        duration: instantDuration(),
        midiProperties: { otherActivityCompatible: false },
      },
    });
    // only enemies roll the save; the missing-hit-points test is by hand
    foundry.utils.setProperty(knell, "build.targetOverride.affects.type", "enemy");
    return [knell];
  }

}
