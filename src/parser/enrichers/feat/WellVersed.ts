import _UsesOptin from "./_UsesOptin";

/** Northlands Well-Versed: Useful Knowledge gives Advantage on an Intelligence (Arcana, History, Nature or Religion) check, spending a use. */
export default class WellVersed extends _UsesOptin {

  get optinName(): string {
    return "Useful Knowledge";
  }

  get optinDescription(): string {
    return "Advantage on an Intelligence (Arcana or History or Nature or Religion) check";
  }

  get optinFlags(): { flag: string; keywords: string }[] {
    return [{ flag: "skill.advantage", keywords: "ability.int && (skill.arc || skill.his || skill.nat || skill.rel)" }];
  }

}
