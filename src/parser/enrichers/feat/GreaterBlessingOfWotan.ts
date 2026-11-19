import _PassiveOptins from "./_PassiveOptins";

/** Northlands Greater Blessing of Wotan: Lore Master is an AC5e opt-in on the four skills Lore Bound picks from. Augury comes from DDB. */
export default class GreaterBlessingOfWotan extends _PassiveOptins {

  get effectName(): string {
    return "Lore Master";
  }

  get effectDescription(): string {
    return "Advantage on checks with the skill chosen for Lore Bound (Blessing of Wotan).";
  }

  get optins(): { flag: string; name: string; description: string; keywords?: string }[] {
    return [
      { flag: "skill.advantage", name: "Lore Master", description: "The skill you chose for Lore Bound", keywords: "skill.arc || skill.his || skill.nat || skill.rel" },
    ];
  }

}
