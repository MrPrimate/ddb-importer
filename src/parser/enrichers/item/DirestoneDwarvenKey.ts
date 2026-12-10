import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { itemFeature, itemProperty, itemUses } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Direstone Dwarven Key (The Griffon's Saddlebag: Book Two): a +1 handaxe (DDB's) whose hits on a
 * stone object are critical hits (by hand). An action and the command word open a doorway up to 5
 * feet across through stone no more than 2 feet thick until the end of your next turn; creatures and
 * objects still in it are ejected and take 1d6 bludgeoning. Once per 12 hours, a period dnd5e lacks:
 * the item's use, regained by hand.
 */
export default class DirestoneDwarvenKey extends WeaponProperties {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Open a Doorway", {
        activationType: "action",
        charges: "1",
        condition: "Speak the command word and strike a fixed stone surface no more than 2 feet thick: it pulls apart into a doorway up to 5 feet across, closing at the end of your next turn. Usable again after 12 hours (restore the use by hand)",
        range: { value: "5", units: "ft" },
        duration: { value: "", units: "spec", special: "Until the end of your next turn" },
      }),
      itemProperty("Doorway Closes", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        damageParts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 6, types: ["bludgeoning"] })],
        condition: "When the doorway disappears: each creature or object still in it is ejected to an unoccupied space on a random side of the surface",
        range: { value: null, units: "spec", special: "Each creature or object in the doorway" },
        noeffect: true,
        data: {
          duration: instantDuration(),
          target: {
            override: true,
            affects: { count: "", type: "creatureOrObject", choice: false, special: "" },
            template: { count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "ft" },
          },
        },
      }),
    ];
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "1");
  }

}
