import WeaponProperties from "./_WeaponProperties";
import { itemFeature, offMidiHitPath } from "./_ItemActivities";
import { activityDuration, feetRange } from "../data/ActivityShapes";

/**
 * Ether Spear (The Griffon's Saddlebag: Book One): a +2 spear dealing Force damage (DDB's). Taking
 * the Attack action, you can reach through the Ethereal Plane to a space within 20 feet, attacking
 * targets within 5 feet of it that turn, ignoring Half Cover and treating Three-Quarters Cover as
 * Half (Ethereal Reach). A Bonus Action sees 60 feet across the Ethereal and Material Planes for 1
 * minute, once per dawn (Ethereal Sight, on DDB's dawn use).
 */
export default class EtherSpear extends WeaponProperties {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.stopDefaultActivity) return [];
    return [
      itemFeature("Ethereal Reach", {
        activationType: "special",
        condition: "You take the Attack action holding the spear: choose a space you can see within 20 feet. Until the end of the turn your melee attacks with it reach targets within 5 feet of that space, ignoring Half Cover and treating Three-Quarters Cover as Half",
        range: feetRange("20"),
      }),
      itemFeature("Ethereal Sight", {
        activationType: "bonus",
        condition: "See 60 feet into the Ethereal Plane while on the Material Plane, or the reverse",
        charges: "1",
        duration: activityDuration({ units: "minute", value: "1" }),
      }),
    ].map(offMidiHitPath);
  }

}
