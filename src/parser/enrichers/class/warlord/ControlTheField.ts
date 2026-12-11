import _Warlord from "./_Warlord";
import { activitySave } from "../../data/ActivityShapes";

/**
 * Tactician's Presence level 7. Deceptive Movement: when the warlord moves allies (Urgent Orders,
 * Shift the Field), a creature that isn't an ally can be moved up to 5 feet (or half its Speed) if
 * it fails an Intelligence save (DC 8 + Intelligence modifier + proficiency bonus). Flanking
 * Maneuvers and Coordinated Transitions are played by hand.
 */
export default class ControlTheField extends _Warlord {

  override get type(): IDDBActivityType | null {
    return _Warlord.ACTIVITY_TYPES.SAVE;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Deceptive Movement",
      activationType: "special",
      activationCondition: "You use an ability that moves allied creatures",
      targetType: "enemy",
      targetCount: 1,
      noTemplate: true,
      rangeType: "spec",
      data: {
        save: activitySave({
          ability: ["int"],
          calculation: "int",
        }),
      },
    };
  }

}
