import WeaponProperties from "./_WeaponProperties";
import { itemFeature } from "./_ItemActivities";

/**
 * Prying Mace (The Griffon's Saddlebag: Book Two): a +1 mace (DDB's). Rolling a 20 on an attack with
 * it against a living creature with an Intelligence of 6 or higher that speaks a language reveals
 * the last lie it told, as the phrases used, not the truth behind them (Pry the Lie).
 */
export default class PryingMace extends WeaponProperties {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Pry the Lie", {
        activationType: "special",
        condition: "You roll a 20 on an attack roll with the mace against a living creature with an Intelligence of 6 or higher that speaks at least one language: you learn the phrases of the last lie it told, but not the truth behind it (or the meaning, in a language you don't understand)",
      }),
    ];
  }

}
