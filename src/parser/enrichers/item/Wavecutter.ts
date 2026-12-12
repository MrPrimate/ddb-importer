import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { itemProperty, itemUses } from "./_ItemActivities";
import { activityTemplate, damagePatch, instantDuration, selfRange } from "../data/ActivityShapes";

/**
 * Wavecutter (The Griffon's Saddlebag: Book Two; one record per axe, and the root): a +1 axe (DDB's).
 * Once per dawn, forgoing one attack of the Attack action releases a crashing wave in a 30-foot cone:
 * DC 15 Dexterity, 4d8 bludgeoning and Prone on a failure, half and not Prone on a success (Crashing
 * Wave, in place of DDB's save, which the root record carries bare); the water then puts out
 * unprotected flames within 30 feet.
 */
export default class Wavecutter extends WeaponProperties {

  static WAVE = "Crashing Wave";

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemProperty(Wavecutter.WAVE, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        save: { ability: ["dex"], dc: "15" },
        damageParts: [DDBEnricherData.basicDamagePart({ number: 4, denomination: 8, types: ["bludgeoning"] })],
        onSave: "half",
        condition: "When you take the Attack action with the axe, forgo one of your attacks and speak its command word: the wave then extinguishes unprotected flames within 30 feet of the cone",
        template: activityTemplate({ type: "cone", size: "30" }),
        range: selfRange(),
        charges: "1",
        // the wave takes the place of an attack, so midi must not roll it with one
        midiOtherActivityCompatible: false,
        data: {
          damage: damagePatch({ critical: false }),
          duration: instantDuration(),
        } as Partial<I5eActivity>,
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [{ name: "Status: Prone", activityMatch: Wavecutter.WAVE, statuses: ["Prone"], options: { transfer: false } }];
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "1", [{ period: "dawn", type: "recoverAll" }]);
  }

}
