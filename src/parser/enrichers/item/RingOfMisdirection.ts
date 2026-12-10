import DDBEnricherData from "../data/DDBEnricherData";
import { itemCast, itemUses, setItemCastDetails } from "./_ItemActivities";
import { durationPatch } from "../data/ActivityShapes";

/**
 * Ring of Misdirection (The Griffon's Saddlebag: Book Two): 1d3 + 3 charges when found (6, rolled at
 * its maximum), none regained; the ring becomes nonmagical after the last. When an opportunity attack
 * hits you, your reaction and a charge cast mislead: the double takes the hit, and you and it can move
 * up to your remaining speed without provoking opportunity attacks. No concentration, lasting until
 * the end of your next turn. DDB's utility is replaced.
 */
export default class RingOfMisdirection extends DDBEnricherData {

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [itemCast("Mislead", { charges: 1 })];
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "6");
  }

  override async cleanup(): Promise<void> {
    setItemCastDetails(this.data, {
      Mislead: {
        activation: { type: "reaction", value: 1, condition: "When you're hit by an opportunity attack: your illusory double is hit instead, and you and the double can immediately move up to your remaining speed without provoking opportunity attacks. The ring becomes nonmagical when its last charge is used (remove its magical property by hand)" },
        duration: durationPatch({ units: "round", value: "1", special: "Until the end of your next turn", concentration: false }),
        ignoreProperties: ["concentration"],
      },
    });
  }

}
