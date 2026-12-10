import DDBEnricherData from "../data/DDBEnricherData";
import { itemCheck } from "./_ItemActivities";
import { specialDuration } from "../data/ActivityShapes";

/**
 * Soarsled (Exploring Eberron): Activate, a Magic action while standing on the sled in a Syranian
 * manifest zone, makes it hover and carry you (30 feet of movement once per turn, up to 400 pounds);
 * outside a zone it activates once for a total of 10 minutes of flight and then needs 8 hours in a
 * zone (by hand). Each turn a Magic action and a DC 12 Dexterity (Acrobatics) check moves it up to
 * 60 feet more on a success.
 */
export default class Soarsled extends DDBEnricherData {

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Activate",
      activationType: "action",
      activationCondition: "Stand on the sled in Sharn or another Syranian manifest zone: it hovers beneath you, and once per turn you can mentally move it up to 30 feet in any direction. Outside a manifest zone it can be activated only once, for 10 minutes of flight in total",
      overrideActivation: true,
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      data: {
        duration: specialDuration("Until you step off the sled (10 minutes in total outside a manifest zone)"),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemCheck("Surge", {
        ability: "dex",
        skill: "acr",
        dc: "12",
        condition: "Once each turn while the sled hovers: on a success, move the sled up to an additional 60 feet",
        self: true,
      }),
    ];
  }

}
