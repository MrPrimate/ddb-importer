import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Red Claw's Regalia (The Griffon's Saddlebag: Book One): DDB's effect raises Constitution by 2 to a
 * maximum of 22 with Advantage on Constitution saves. Its Fire Resistance carries a restriction, so
 * the parse builds none: a second effect adds it. Cold tolerance and walking on molten rock are text.
 */
export default class RedClawsRegalia extends DDBEnricherData {

  override get effects(): IDDBEffectHint[] {
    return [{
      name: "Red Claw's Regalia: Fire Resistance",
      changes: [DDBEnricherData.ChangeHelper.unsignedAddChange("fire", 20, "system.traits.dr.value")],
      options: {
        transfer: true,
        durationSeconds: null,
        expiry: null,
        description: "Resistance to Fire damage. You tolerate temperatures of 0 degrees Fahrenheit or lower, and can stand on and move across molten rock unharmed.",
      },
    }];
  }

}
