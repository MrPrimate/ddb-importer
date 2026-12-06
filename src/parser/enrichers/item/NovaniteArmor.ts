import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature, itemProperty, itemUses } from "./_ItemActivities";

/**
 * Novanite Armor (The Griffon's Saddlebag: Book Two): one record per armor and DDB's root. DDB's +1
 * AC. An action picks a space within 30 feet: you vanish into the Astral Plane and reappear there at
 * the start of your next turn, taking 3d6 force and the nearest unoccupied space if it is occupied
 * (Astral Leap, with Occupied Arrival). It recharges after 12 hours, a period dnd5e lacks: one use,
 * restored by hand. When you vanish and when you reappear, other creatures within 10 feet make a DC
 * 15 Strength save: 3d6 force and pulled 10 feet toward the space you left or pushed 10 feet from the
 * one you reach, half and unmoved on a success (Planar Wake). DDB's save, an action spending
 * nothing, is replaced.
 */
export default class NovaniteArmor extends DDBEnricherData {

  static LEAP = "Astral Leap";

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const leap = itemFeature(NovaniteArmor.LEAP, {
      type: DDBEnricherData.ACTIVITY_TYPES.TELEPORT,
      activationType: "action",
      condition: "Speak the armor's command word and choose a space you can see: you vanish into a planar tear (resolve Planar Wake), remain in the Astral Plane, and reappear there at the start of your next turn (move the token then, and resolve Planar Wake again). Usable again after 12 hours: restore the use by hand",
      charges: "1",
      range: { value: "30", units: "ft" },
    });
    foundry.utils.setProperty(leap, "overrides.data.teleport", { override: true, units: "ft", value: "30" });
    return [
      leap,
      itemProperty("Planar Wake", DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        save: { ability: ["str"], formula: "15" },
        damageParts: [DDBEnricherData.basicDamagePart({ number: 3, denomination: 6, types: ["force"] })],
        onSave: "half",
        condition: "When you vanish and again when you reappear, each other creature within 10 feet (not you): on a failure a creature is pulled up to 10 feet toward the space you left, or pushed 10 feet away from the space you reappear in; on a success it isn't moved",
        template: { type: "radius", size: "10" },
        range: { value: null, units: "self" },
        noeffect: true,
        data: { duration: { value: "", units: "inst", special: "", override: true } },
      }),
      itemProperty("Occupied Arrival", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        damageParts: [DDBEnricherData.basicDamagePart({ number: 3, denomination: 6, types: ["force"] })],
        condition: "You would reappear in a space already occupied by an object or a creature: you appear in the nearest unoccupied space instead",
        selfTarget: true,
        noeffect: true,
        data: { duration: { value: "", units: "inst", special: "", override: true } },
      }),
    ];
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "1");
  }

}
