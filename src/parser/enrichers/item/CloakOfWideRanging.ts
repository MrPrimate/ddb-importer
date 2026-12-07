import DDBEnricherData from "../data/DDBEnricherData";
import { optinAbilitySaveAdvantage } from "./_NorthlandsItems";

/** Cloak of Wide-Ranging (Northlands Worldbook): Advantage on Constitution saves against Exhaustion from a long day's travel, as an opt-in. */
export default class CloakOfWideRanging extends DDBEnricherData {

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return optinAbilitySaveAdvantage(
      "Cloak of Wide-Ranging",
      "con",
      "A Constitution saving throw to avoid Exhaustion after traveling for more than 8 hours in a day",
      "Advantage on Constitution saving throws to avoid levels of Exhaustion after traveling for more than 8 hours in a day.",
    );
  }

}
