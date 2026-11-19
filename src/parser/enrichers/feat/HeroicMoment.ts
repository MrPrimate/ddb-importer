import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Dr Dhrolin's Action Hero, the "Heroic Moment" DDB action: the first failed Athletics check
 * each day becomes a success. The use and its daily recovery are set on the feat (ActionHero).
 */
export default class HeroicMoment extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      activationType: "special",
      activationCondition: "You fail your first Athletics check of the day: you succeed instead",
    };
  }

}
