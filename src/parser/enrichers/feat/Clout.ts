import _PassiveOptins from "./_PassiveOptins";

/** Northlands Clout: an AC5e opt-in on Deception, Intimidation and Persuasion with martial folk. The Inspiring Leader bonus is description. */
export default class Clout extends _PassiveOptins {

  get effectName(): string {
    return "Strong Influence";
  }

  get effectDescription(): string {
    return "Advantage on Charisma (Deception, Intimidation, and Persuasion) checks with Vikings, professional warriors, and other martial folk.";
  }

  get optins(): { flag: string; name: string; description: string; keywords?: string }[] {
    return [
      { flag: "skill.advantage", name: "Strong Influence", description: "With Vikings or warriors or other martial folk", keywords: "skill.dec || skill.itm || skill.per" },
    ];
  }

}
