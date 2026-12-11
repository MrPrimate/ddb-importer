import DDBEnricherData from "../data/DDBEnricherData";
import { setItemCastDetails } from "./_ItemActivities";
import { activityRange, bonusActivation, durationPatch, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Potion of Fog (Obojima: Tales from the Tall Grass): drinking it pours Fog Cloud from your mouth,
 * centred on you and moving with you, without concentration, for 1 hour; as an action you can expel
 * the rest so it stays where it is. DDB's Fog Cloud cast spends the potion: it is cast without
 * concentration on the drinker, and the bare Drink utility the parse built beside it is not.
 */
export default class PotionOfFog extends DDBEnricherData {

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override async cleanup(): Promise<void> {
    setItemCastDetails(this.data, {
      "Fog Cloud": {
        activation: bonusActivation("Drink the potion: place the cloud on your own token so it is centred on you and moves with you; as an action you can expel the rest so it stays in that space for the rest of the hour (detach the area from your token)"),
        range: activityRange({ units: "self", value: "" }),
        ignoreProperties: ["concentration"],
        duration: durationPatch({ units: "hour", value: "1", special: "" }),
        // a radius is an emanation that follows the drinker's token; expelling detaches it by hand
        target: targetPatch({
          type: "creature",
          count: "",
          choice: false,
          special: "",
          template: templatePatch({ count: "1", contiguous: false, type: "radius", size: "20", units: "ft" }),
        }),
      },
    });
  }

}
