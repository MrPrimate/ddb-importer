import DDBEnricherData from "../data/DDBEnricherData";
import { specialDuration } from "../data/ActivityShapes";

/**
 * Whispergust Mote (The Griffon's Saddlebag: Book Two): a sentient breath of air, a magical object
 * rather than a creature (flying speed 20 feet, hover, AC 10, 5 hit points, resistance to all damage,
 * all hit points back from gust of wind). It acts on its own, using its action to turn invisible when
 * it senses danger: the parse's touch utility becomes a description of that, aimed at nothing.
 */
export default class WhispergustMote extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Turn Invisible",
      activationType: "special",
      activationCondition: "The mote uses its own action to become invisible, usually only when it senses danger",
      targetType: "self",
      data: {
        range: { override: true, value: null, units: "self", special: "" },
        duration: specialDuration("Until the mote chooses to appear"),
      },
    };
  }

}
