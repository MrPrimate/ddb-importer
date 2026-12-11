import { itemFeature, offMidiHitPath } from "./_ItemActivities";
import DDBEnricherData from "../data/DDBEnricherData";
import { activityRoll } from "../data/ActivityShapes";

/**
 * Staff of Favorable Winds (The Griffon's Saddlebag: Book One, attunement by a Druid, Sorcerer, Warlock or
 * Wizard): 10 charges, 1d6 + 4 back at dawn, casting cone of cold (5), feather fall (1), gust of wind (2)
 * or wind wall (3) at your spell save DC (DDB's casts). A Magic action stirs the air for a harmless
 * sensory effect (Stir the Air). Expending the last charge calls for a d20, a 1 destroying it (Last
 * Charge). Wind-made Difficult Terrain costing no extra movement is description only.
 */
export default class StaffOfFavorableWinds extends DDBEnricherData {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      offMidiHitPath(itemFeature("Stir the Air", {
        activationType: "action",
        condition: "While holding the staff: a harmless sensory effect using the air around you, such as rustling leaves, slamming shutters or billowing clothes",
      })),
      offMidiHitPath(itemFeature("Last Charge", {
        condition: "You expend the staff's last charge: on a 1, it turns to dust and is blown away",
        roll: activityRoll({ formula: "1d20", name: "Last Charge" }),
      })),
    ];
  }

}
