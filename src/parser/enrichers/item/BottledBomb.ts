import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Bottled Bomb (Obojima: Tales from the Tall Grass): thrown at a point within 60 feet, it explodes;
 * each creature within 5 feet of it makes a DC 14 Dexterity save, 1d8 Force damage on a failure and
 * half on a success (the parse read a touched creature and no damage on a success).
 */
export default class BottledBomb extends DDBEnricherData {

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Throw",
      activationType: "action",
      overrideActivation: true,
      overrideTarget: true,
      data: {
        range: { value: "60", units: "ft", special: "", override: true },
        target: {
          override: true,
          affects: { type: "creature", count: "", choice: false, special: "" },
          template: { contiguous: false, type: "sphere", size: "5", units: "ft", count: "1" },
        },
        save: { ability: ["dex"], dc: { calculation: "", formula: "14" } },
        damage: { onSave: "half", parts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 8, types: ["force"] })] },
        duration: { value: "", units: "inst", special: "", override: true },
      } as Partial<I5eActivity>,
    };
  }

}
