import DDBEnricherData from "../data/DDBEnricherData";
import { setItemCastCharges, setItemCastDetails } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Mockingblade: after a hit on your turn, a bonus action and a charge cast vicious mockery at the
 * creature hit. The printed charge cost stands, although an item's cantrips are otherwise cast at
 * will. You are proficient with the sword while attuned to it.
 */
export default class Mockingblade extends DDBEnricherData {

  static SPELL = "Vicious Mockery";

  // the weapon attack is instantaneous; the parse reads the insult's 1 minute from the text
  override get activity(): IDDBActivityData {
    return { primaryOnly: true, data: { duration: instantDuration() } };
  }

  override get override(): IDDBOverrideData {
    return { data: { system: { proficient: 1 } } };
  }

  override async cleanup(): Promise<void> {
    setItemCastCharges(this.data, [{ spell: Mockingblade.SPELL, charges: 1 }]);
    setItemCastDetails(this.data, {
      [Mockingblade.SPELL]: { activation: { type: "bonus", value: 1, condition: "After you hit a creature with the weapon on your turn" } },
    });
  }

}
