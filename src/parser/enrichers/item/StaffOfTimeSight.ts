import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature } from "./_ItemActivities";
import { staffSpellBonusEffect } from "./_SpellcastingStaff";

/**
 * Staff of Time Sight (Dr Dhrolin's Dictionary of Dinosaurs): DDB's +2 quarterstaff and its 2
 * charges (1 regained at dawn) stand. The +2 also applies to spell attacks and save DCs (a transfer
 * effect). At the end of your turn in combat, Undo Turn spends 1 charge to undo the whole turn and
 * take it again.
 */
export default class StaffOfTimeSight extends DDBEnricherData {

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Undo Turn", {
        condition: "At the end of your turn in combat, while wielding the staff: undo your entire turn (all actions, movement and damage dealt or received) and take it again",
        charges: "1",
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [staffSpellBonusEffect("Staff of Time Sight", 2)];
  }

}
