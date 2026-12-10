import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { itemProperty, offMidiHitPath } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Wyvernwing (The Griffon's Saddlebag: Book One): a +1 Greatsword with 4 charges, 1d4 back at dawn
 * (DDB's). A Magic action and a charge fan it open into a buffeting wind, in a 15-foot Cone (Buffeting
 * Wind: Cone, DDB's parsed save) or on every other creature within 5 feet of you (Buffeting Wind: Around
 * You): a DC 15 Dexterity save, 2d6 Bludgeoning and a push of up to 10 feet away on a failure, half damage
 * only on a success.
 */
export default class Wyvernwing extends WeaponProperties {

  static wind(name: string, template: I5eActivityTarget["template"], condition: string): IDDBAdditionalActivity {
    return offMidiHitPath(itemProperty(name, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
      activationType: "action",
      condition: `Flick the sword open and swing it down: ${condition}. A creature that fails is also pushed up to 10 feet away from you`,
      save: { ability: ["dex"], formula: "15" },
      damageParts: [DDBEnricherData.basicDamagePart({ number: 2, denomination: 6, types: ["bludgeoning"] })],
      onSave: "half",
      template,
      range: { value: null, units: "self" },
      charges: "1",
      noeffect: true,
      data: { duration: instantDuration() },
    }));
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.stopDefaultActivity) return [];
    return [
      Wyvernwing.wind("Buffeting Wind: Cone", { type: "cone", size: "15" }, "creatures in a 15-foot Cone"),
      Wyvernwing.wind("Buffeting Wind: Around You", { type: "radius", size: "5" }, "all other creatures within 5 feet of you"),
    ];
  }

}
