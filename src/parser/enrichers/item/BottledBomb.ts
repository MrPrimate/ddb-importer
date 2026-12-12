import DDBEnricherData from "../data/DDBEnricherData";
import { activitySave, damagePatch, feetRange, instantDuration, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Bottled Bomb (Obojima: Tales from the Tall Grass): thrown at a point within 60 feet, it explodes;
 * each creature within 5 feet of it makes a DC 14 Dexterity save, 1d8 Force damage on a failure and
 * half on a success (the parse read a touched creature and no damage on a success). The Enhanced and
 * Epic bombs change the DC, the dice and the blast's radius.
 */
export default class BottledBomb extends DDBEnricherData {

  static BOMB = { dc: "14", number: 1, denomination: 8, radius: "5" };

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  override get activity(): IDDBActivityData {
    const { dc, number, denomination, radius } = (this.constructor as typeof BottledBomb).BOMB;
    return {
      name: "Throw",
      activationType: "action",
      overrideActivation: true,
      overrideTarget: true,
      data: {
        range: feetRange("60"),
        target: targetPatch({
          type: "creature",
          count: "",
          choice: false,
          special: "",
          template: templatePatch({ count: "1", contiguous: false, type: "sphere", size: radius, units: "ft" }),
          override: true,
        }),
        save: activitySave({ ability: ["dex"], dc: dc }),
        damage: damagePatch({ onSave: "half", parts: [DDBEnricherData.basicDamagePart({ number, denomination, types: ["force"] })] }),
        duration: instantDuration(),
      } as Partial<I5eActivity>,
    };
  }

}
