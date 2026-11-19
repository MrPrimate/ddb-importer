import _UsesOptin from "./_UsesOptin";

/**
 * Northlands Blessing of Skadi: Hunter's Eye gives Advantage on a ranged weapon attack made with
 * the Attack action, spending its Short Rest use (the `HuntersEye` action is no longer an action of
 * its own). Snowpace is description.
 */
export default class BlessingOfSkadi extends _UsesOptin {

  get optinName(): string {
    return "Hunter's Eye";
  }

  get optinDescription(): string {
    return "Advantage on a ranged weapon attack made with the Attack action";
  }

  get optinFlags(): { flag: string; keywords: string }[] {
    return [{ flag: "attack.advantage", keywords: "actionType.rwak" }];
  }

}
