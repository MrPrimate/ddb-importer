import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature } from "./_ItemActivities";
import { activityDuration, activityRoll, feetRange } from "../data/ActivityShapes";

/**
 * Spindle of Fate (The Book of Many Things): 6 charges (1d6 at dawn, DDB's). Battle Foreknowledge
 * (1 charge, when you roll initiative): add or subtract your proficiency bonus. Doom Foretold (an
 * action, 2 charges, a creature within 30 feet, an hour): you sense its direction and once per turn
 * add 1d6 to damage you deal it (Doom Damage). Twist of Fate (a reaction, 3 charges, within 60 feet):
 * a failed save or missed attack succeeds, or the reverse. The parse made a damage action for a charge.
 */
export default class SpindleOfFate extends DDBEnricherData {

  static DOOM = "Doom Foretold";

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Battle Foreknowledge", {
        condition: "When you roll initiative: add or subtract your proficiency bonus",
        charges: "1",
        roll: activityRoll({ formula: "@prof", name: "Proficiency Bonus" }),
      }),
      itemFeature(SpindleOfFate.DOOM, {
        activationType: "action",
        condition: "A creature within 30 feet: you sense its direction and movement on the same plane; ends if you doom another",
        charges: "2",
        targetCreature: true,
        range: feetRange("30"),
        duration: activityDuration({ units: "hour", value: "1" }),
        effects: true,
      }),
      itemFeature("Doom Damage", {
        condition: "Once per turn when you deal damage to the doomed creature: add it to the damage",
        targetCreature: true,
        roll: activityRoll({ formula: "1d6", name: "Doom" }),
      }),
      itemFeature("Twist of Fate", {
        activationType: "reaction",
        condition: "When a creature within 60 feet makes a saving throw or an attack roll: a failed save succeeds or a miss hits, or the reverse",
        charges: "3",
        targetCreature: true,
        range: feetRange("60"),
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [{
      name: "Doom Foretold",
      activityMatch: SpindleOfFate.DOOM,
      // the wielder may add the 1d6 once per turn (as Omen of Doom's grant, an opt-in: "you can roll")
      ac5eChanges: [DDBEnricherData.ChangeHelper.ac5eChange("optin; bonus=1d6; oncePerTurn; effectOriginTokenId === tokenId; name=Doom Foretold", 20, "flags.automated-conditions-5e.grants.damage.bonus")],
      options: { transfer: false, durationSeconds: 3600, description: "Doomed: the spindle's wielder senses your direction and adds 1d6 to damage dealt to you once per turn." },
    }];
  }

}
