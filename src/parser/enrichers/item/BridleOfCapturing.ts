import DDBEnricherData from "../data/DDBEnricherData";
import { itemCheck, itemFeature, itemProperty } from "./_ItemActivities";
import { permanentDuration } from "../data/ActivityShapes";

/**
 * Bridle of Capturing (Infernal Machine Rebuild): an action and the command word lash the bridle
 * at a beast within 20 feet, which makes a DC 17 Charisma save or falls under your command as if
 * subjected to dominate beast (Charmed, until released). A success makes it immune to the bridle
 * until the next dawn. You release a bound creature as a bonus action, and the creature makes a
 * DC 17 Charisma check each dawn to break free. The parser built the save as a 20-foot radius
 * around you.
 */
export default class BridleOfCapturing extends DDBEnricherData {

  static CAPTURE = "Capture Beast";

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get clearAutoStatusEffect(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemProperty(BridleOfCapturing.CAPTURE, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        save: { ability: ["cha"], formula: "17" },
        activationType: "action",
        condition: "Hold one end and speak the command word; a beast you can see. On a success it is immune to the bridle until the next dawn",
        range: { value: "20", units: "ft" },
        data: {
          target: {
            override: true,
            template: { count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "ft" },
            affects: { count: "1", type: "creature", choice: false, special: "A beast" },
            prompt: false,
          },
          duration: permanentDuration(),
        },
      }),
      itemFeature("Release", {
        activationType: "bonus",
        condition: "Release a creature you bound with the bridle",
        targetCreature: true,
      }),
      itemCheck("Break Free", {
        ability: "cha",
        dc: "17",
        activationType: "special",
        condition: "Each dawn, the creature controlled by the bridle; on a success it is no longer affected",
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Bridle of Capturing: Charmed",
        activityMatch: BridleOfCapturing.CAPTURE,
        statuses: ["Charmed"],
        options: {
          transfer: false,
          description: "Under the command of the creature that bound it, as if subjected to the dominate beast spell, until released as a bonus action or it succeeds on a DC 17 Charisma check at dawn.",
        },
      },
    ];
  }

}
