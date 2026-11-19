import _UsesOptin from "./_UsesOptin";

/**
 * Northlands Blessing of Heimdall: Awareness of the Guardian gives Advantage on a Wisdom
 * (Perception) check, spending a use. Vigilance (the `Vigilance` action) has its own once per Long
 * Rest use. Perception and Horn proficiency come from DDB.
 */
export default class BlessingOfHeimdall extends _UsesOptin {

  get optinName(): string {
    return "Awareness of the Guardian";
  }

  get optinDescription(): string {
    return "Advantage on a Wisdom (Perception) check";
  }

  get optinFlags(): { flag: string; keywords: string }[] {
    return [{ flag: "skill.advantage", keywords: "skill.prc" }];
  }

}
