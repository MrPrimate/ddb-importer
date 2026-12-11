import DDBEnricherData from "../data/DDBEnricherData";
import { itemCheck, itemFeature } from "./_ItemActivities";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Glass Carver (The Griffon's Saddlebag: Book Two): a magic dagger. While holding it, an action cuts
 * a glowing line up to 1 foot long into nonmagical glass up to 1 inch thick; the lines last while
 * you concentrate (as if on a spell, started by the first cut, with further lines their own
 * activity so the concentration carries on) and repair themselves when it ends. Completing a cutout shape
 * takes a Dexterity (Sleight of Hand) check, DC 8 + half the number of actions it took (entered by
 * hand): a success removes it silently, a failure shatters it. Returning the shape and retracing it
 * for 1 minute repairs the glass as the mending spell does.
 */
export default class GlassCarver extends DDBEnricherData {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Cut Glass", {
        activationType: "action",
        condition: "Start cutting while holding the dagger: cut a straight line up to 1 foot long into nonmagical glass no more than 1 inch thick. Concentration ends early if you stop holding the dagger or leave the glass's reach; the lines then vanish and repair themselves",
        duration: activityDuration({ units: "spec", special: "Until your concentration ends", concentration: true }),
      }),
      // using Cut Glass again would end and restart the concentration that keeps the earlier lines
      itemFeature("Cut Another Line", {
        activationType: "action",
        condition: "While concentrating on Cut Glass: cut another straight line up to 1 foot long into the same glass, keeping your concentration",
      }),
      itemCheck("Remove the Cutout", {
        ability: "dex",
        skill: "slt",
        dc: "",
        self: true,
        condition: "As part of the action that completes the shape: DC 8 + half the number of actions it took to form it. Success removes it silently; failure shatters it. Either way your concentration ends without repairing the glass",
      }),
      itemFeature("Retrace the Cuts", {
        activationType: "minute",
        condition: "With the original glass shape back in its hole: the glass is seamlessly repaired, as if by the mending spell",
      }),
    ];
  }

}
