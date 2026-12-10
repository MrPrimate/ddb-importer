import DDBEnricherData from "../data/DDBEnricherData";
import { setItemCastDetails } from "./_ItemActivities";
import { specialDuration } from "../data/ActivityShapes";

/**
 * Helmsman's Shelter (The Griffon's Saddlebag: Book One): a +1 shield (DDB's AC) granting +1 to ability
 * checks to control a waterborne vehicle (text). 5 charges back at dawn (DDB's): 3 cast control water
 * (DC 15), or a Magic action and 1 charge takes control of a water vehicle with a rudder within 300
 * feet until the start of your next turn, steering it up to 90 degrees; a creature at its rudder makes
 * a DC 15 Strength save to keep control (Seize the Rudder, DDB's save).
 */
export default class HelmsmansShelter extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Seize the Rudder",
      activationCondition: "Take control of a water vehicle with a rudder you can see: alter its direction by up to 90 degrees, keeping control until the start of your next turn. A creature controlling its rudder makes the save, keeping control on a success",
      overrideActivation: true,
      noTemplate: true,
      overrideTarget: true,
      targetType: "creature",
      data: {
        range: { value: "300", units: "ft", special: "", override: true },
        duration: specialDuration("Until the start of your next turn"),
      } as Partial<I5eActivity>,
    };
  }

  override async cleanup(): Promise<void> {
    setItemCastDetails(this.data, { "Control Water": { dc: 15 } });
  }

}
