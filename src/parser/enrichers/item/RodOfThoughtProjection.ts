import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature, itemProperty } from "./_ItemActivities";
import { activityDuration, durationPatch, feetRange, specialDuration } from "../data/ActivityShapes";

/**
 * Rod of Thought Projection (The Griffon's Saddlebag: Book Two): an action opens a telepathic
 * connection with a willing humanoid you can see within 120 feet, lasting while you concentrate
 * (Mental Connection). An unwilling humanoid makes a DC 13 Wisdom save or is connected anyway,
 * repeating the save at the end of each of its turns; once per dawn (Unwilling Connection, DDB's save
 * and dawn use without its 120-foot area; Mental Connection then starts the concentration). As part
 * of opening it, or an action later, you see and hear through the creature until the start of your
 * next turn, Blinded and Deafened to your own senses (Borrow Senses).
 */
export default class RodOfThoughtProjection extends DDBEnricherData {

  static SENSES = "Borrow Senses";

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const special = "While you concentrate, until the creature closes it or moves more than 120 feet away";
    const concentration = activityDuration({ units: "spec", special, concentration: true });
    return [
      itemFeature("Mental Connection", {
        activationType: "action",
        condition: "While holding the rod: a willing humanoid you can see. You can communicate with it telepathically for the duration",
        range: feetRange("120"),
        targetCreature: true,
        duration: concentration,
      }),
      itemProperty("Unwilling Connection", DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        save: { ability: ["wis"], dc: "13" },
        activationType: "action",
        condition: "The humanoid is unwilling: on a failure the connection is established anyway, so use Mental Connection as part of this action to start concentrating on it. The creature knows of the effect, and repeats the save at the end of each of its turns, ending the connection on a success",
        range: feetRange("120"),
        charges: "1",
        // concentration starts on use, before the target saves: Mental Connection starts it on a failure
        data: { duration: durationPatch({ value: "", units: "spec", special, override: true }) },
      }),
      itemFeature(RodOfThoughtProjection.SENSES, {
        activationType: "action",
        condition: "As part of the action that opens the connection, or as an action while it remains open: see through the creature's eyes and hear what it hears, gaining its special senses",
        duration: specialDuration("Until the start of your next turn"),
        effects: true,
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Rod of Thought Projection: Borrowed Senses",
        activityMatch: RodOfThoughtProjection.SENSES,
        statuses: ["Blinded", "Deafened"],
        options: { transfer: false, expiry: "sourceStart", description: "Blind and deaf with regard to your own senses until the start of your next turn: you see and hear through the connected creature instead." },
      },
    ];
  }

}
