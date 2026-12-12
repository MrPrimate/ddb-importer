import DDBEnricherData from "../data/DDBEnricherData";
import { itemCheck } from "./_ItemActivities";
import { activitySave, damagePatch, feetRange, instantDuration, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Cladophlebis Rhizome (Rhizome Grenade) (Dr Dhrolin's Dictionary of Dinosaurs): extracted with a
 * DC 10 Sleight of Hand check, it is thrown as an action (20/60 feet); each creature in a 5-foot
 * emanation of where it lands makes a DC 12 Dexterity save or takes 1d4 bludgeoning and 1d4 fire.
 * DDB's parse rolled both dice twice. The plant's own detonation when stepped on is described.
 */
export default class CladophlebisRhizome extends DDBEnricherData {

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Rhizome Grenade",
      activationType: "action",
      activationCondition: "A humanoid throws the grenade: range 20 feet, or up to 60 feet",
      overrideActivation: true,
      targetType: "creature",
      overrideTarget: true,
      data: {
        range: feetRange("60"),
        target: targetPatch({
          type: "creature",
          count: "",
          choice: false,
          special: "",
          template: templatePatch({ count: "", contiguous: false, type: "radius", size: "5", units: "ft" }),
          override: true,
        }),
        duration: instantDuration(),
        save: activitySave({ ability: ["dex"], dc: "12" }),
        damage: damagePatch({
          onSave: "none",
          includeBase: false,
          parts: [
            DDBEnricherData.basicDamagePart({ number: 1, denomination: 4, types: ["bludgeoning"] }),
            DDBEnricherData.basicDamagePart({ number: 1, denomination: 4, types: ["fire"] }),
          ],
        }),
      } as Partial<I5eActivity>,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemCheck("Extract the Rhizome", {
        ability: "dex",
        skill: "slt",
        dc: "10",
        self: true,
        condition: "Carefully extract the rhizome from the plant so it can be used as a grenade",
      }),
    ];
  }

}
