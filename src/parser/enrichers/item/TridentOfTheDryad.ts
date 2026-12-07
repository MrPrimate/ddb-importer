import WeaponProperties from "./_WeaponProperties";
import { itemFeature, offMidiHitPath } from "./_ItemActivities";

/**
 * Trident of the Dryad (The Griffon's Saddlebag: Book One): 4 charges, 1d3 + 1 back at dawn (DDB's).
 * Within 5 feet of a Large or bigger tree, a Bonus Action and a charge teleport you next to another such
 * tree within 60 feet of it (Tree Stride). Once per dawn a Magic action plants it as a 60-foot tree with a
 * 20-foot Emanation canopy (Tree Form), around which a Bonus Action and a charge teleport you to another
 * point on its trunk or branches (Climb the Tree); a Magic action while touching it reverts it.
 */
export default class TridentOfTheDryad extends WeaponProperties {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.stopDefaultActivity) return [];
    return [
      offMidiHitPath(itemFeature("Tree Stride", {
        activationType: "bonus",
        charges: "1",
        condition: "While holding the trident within 5 feet of a Large or bigger tree: teleport to an unoccupied space within 5 feet of a second Large or bigger tree within 60 feet of the first",
      })),
      offMidiHitPath(itemFeature("Tree Form", {
        activationType: "action",
        period: "dawn",
        condition: "Plant the trident in fertile ground and speak the command word: it becomes a healthy 60-foot tree with a 5-foot trunk and a canopy in a 20-foot Emanation. While touching it, a Magic action and the command word return it to a trident; creatures in it fall",
      })),
      offMidiHitPath(itemFeature("Climb the Tree", {
        activationType: "bonus",
        charges: "1",
        condition: "While within 5 feet of the trident's tree: teleport to another point on its trunk or within its branches",
      })),
    ];
  }

}
