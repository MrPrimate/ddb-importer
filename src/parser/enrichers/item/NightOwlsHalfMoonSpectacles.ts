import { itemFeature, setItemCastDetails, setItemCastUses } from "./_ItemActivities";
import DDBEnricherData from "../data/DDBEnricherData";
import { actionActivation } from "../data/ActivityShapes";

/**
 * Night Owl's Half-Moon Spectacles (The Griffon's Saddlebag: Book Two): an action casts comprehend
 * languages from them at will (DDB's cast), ending early if you take them off. At the start of a long
 * rest, set beside books or parchment, they make a spectral copy of you that reads, writes or copies
 * spells for the rest (Spectral Copy); you learn what it read or wrote when the rest ends. DDB's
 * utility, an action with a 5-foot area, is replaced.
 */
export default class NightOwlsHalfMoonSpectacles extends DDBEnricherData {

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Spectral Copy", {
        condition: "At the start of a long rest, place the glasses next to a book or stack of parchment: after 10 minutes a spectral copy of you appears in their space, shedding dim light in a 5-foot radius. Choose what it does (reading, writing or copying spells into your spellbook, with the materials it needs). It can't speak, hear or see outside its space, and vanishes if the glasses move or you move more than 30 feet away. When you finish the rest, you learn what it read or wrote",
        duration: { value: "", units: "spec", special: "The long rest" },
      }),
    ];
  }

  override async cleanup(): Promise<void> {
    setItemCastUses(this.data, { unlimited: ["Comprehend Languages"] });
    setItemCastDetails(this.data, {
      "Comprehend Languages": { activation: actionActivation("While wearing the glasses. The spell ends early if you remove them") },
    });
  }

}
