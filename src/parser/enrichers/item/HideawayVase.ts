import DDBEnricherData from "../data/DDBEnricherData";
import { itemCheck, itemFeature, itemProperty } from "./_ItemActivities";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Hideaway Vase (The Griffon's Saddlebag: Book Two): DDB types it a container, which can't have
 * activities, so it becomes wondrous equipment. Removing the lid (an action) shunts the opener onto a
 * demiplane inside unless they pass a DC 13 Charisma save (Large or larger pass; a willing creature
 * can fail), releasing anyone already inside; a creature inside can't move and is blinded for up to
 * 8 hours, leaving with an action unless someone outside holds the lid shut (a reaction and a DC 25
 * Strength check). Once someone leaves, the lid can't be removed for 24 hours. An action restyles
 * the vase. Its AC 12 and 30 hit points are text.
 */
export default class HideawayVase extends DDBEnricherData {

  static LID = "Remove the Lid";

  override get documentStub(): IDDBDocumentStub {
    return {
      documentType: "equipment",
      parsingType: "wondrous",
      replaceDefaultActivity: false,
      systemType: { value: "wondrous" },
    };
  }

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemProperty(HideawayVase.LID, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        activationType: "action",
        condition: "Remove the lid: succeed on the save or be shunted onto the harmless demiplane inside the vase (a Large or larger creature succeeds; a willing Medium or smaller creature can choose to fail). A creature already inside reappears in the nearest unoccupied space and you succeed automatically. The lid then reseals. Can't be removed again for 24 hours after a creature leaves",
        save: { ability: ["cha"], formula: "13" },
        selfTarget: true,
        data: { duration: activityDuration({ units: "hour", value: "8" }) } as Partial<I5eActivity>,
      }),
      itemFeature("Leave the Vase", {
        activationType: "action",
        condition: "While on the demiplane: reappear in the nearest unoccupied space, unless a creature outside holds the lid shut",
      }),
      itemCheck("Hold the Lid Shut", {
        ability: "str",
        dc: "25",
        self: true,
        activationType: "reaction",
        condition: "When a creature attempts to leave the demiplane: hold the lid shut, keeping it inside on a success",
      }),
      itemFeature("Change Style", {
        activationType: "action",
        condition: "While holding the vase: change its style, color, and apparent quality. Its weight doesn't change, and it is always a vase",
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Inside the Vase",
        activityMatch: HideawayVase.LID,
        statuses: ["Blinded"],
        changes: [DDBEnricherData.ChangeHelper.movementMultiplierChange("0", 30)],
        options: {
          transfer: false,
          durationSeconds: 28800,
          description: "On the demiplane inside the vase: you can't move and are blinded, but hear everything outside as if standing in its space. You are shunted out after 8 hours, if the vase is destroyed, or if it is placed in an extradimensional space.",
        },
      },
    ];
  }

}
