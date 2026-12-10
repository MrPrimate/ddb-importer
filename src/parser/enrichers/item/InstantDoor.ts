import DDBEnricherData from "../data/DDBEnricherData";
import { specialDuration } from "../data/ActivityShapes";

/**
 * Instant Door (Book of Ebon Tides): turning the key makes a door through a wall up to 5 feet thick
 * within 5 feet of you, which stays until removed; turning it back seals a normal door into the wall.
 * The parse's 5-foot radius template is dropped.
 */
export default class InstantDoor extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Turn the Key",
      activationCondition: "Turn one way to open a door through a wall up to 5 feet thick, or the other way to turn a nonmagical door into wall",
      targetType: "space",
      overrideTarget: true,
      noTemplate: true,
      data: {
        range: { value: "5", units: "ft", special: "", override: true },
        duration: specialDuration("Until you remove it"),
      },
    };
  }

}
