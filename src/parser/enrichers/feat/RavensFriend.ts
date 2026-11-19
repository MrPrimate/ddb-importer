import _UsesOptin from "./_UsesOptin";

/**
 * Northlands Ravens' Friend: Raven's Whispers gives Advantage on the check of a Study action,
 * spending a use (the `RavensWhispers` action is no longer an action of its own). The skill
 * proficiency comes from DDB.
 */
export default class RavensFriend extends _UsesOptin {

  get optinName(): string {
    return "Raven's Whispers";
  }

  get optinDescription(): string {
    return "Advantage on the ability check of a Study action";
  }

  get optinFlags(): { flag: string; keywords: string }[] {
    return [{ flag: "check.advantage", keywords: "ability.int" }];
  }

}
