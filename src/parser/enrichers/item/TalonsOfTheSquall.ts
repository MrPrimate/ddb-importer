import DDBEnricherData from "../data/DDBEnricherData";
import { optinCheckAdvantage, optinSaveAdvantage } from "./_ItemActivities";

/**
 * Talons of the Squall (Humblewood Tales): DDB's lightning Resistance stands. Advantage on saving
 * throws and ability checks made to resist being moved by strong winds is an AC5e opt-in on saves and
 * on Strength and Dexterity checks, or disabled effects without AC5e. Ignoring the wind and weather
 * penalties to ranged attacks, Perception and flying is described.
 */
export default class TalonsOfTheSquall extends DDBEnricherData {

  static WHEN = "Resisting being moved by strong winds";

  override get effects(): IDDBEffectHint[] {
    const description = "Advantage on saving throws and ability checks made to resist being moved by strong winds. You don't have Disadvantage on ranged attack rolls or Perception checks in strong winds, heavy rain or snowfall, and you can fly at a normal speed in those conditions.";
    return [
      ...optinSaveAdvantage("Talons of the Squall: Strong Winds (Saves)", TalonsOfTheSquall.WHEN, description),
      ...optinCheckAdvantage("Talons of the Squall: Strong Winds (Checks)", ["str", "dex"], TalonsOfTheSquall.WHEN, description),
    ];
  }

}
