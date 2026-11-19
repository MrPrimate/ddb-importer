import _PassiveOptins from "./_PassiveOptins";

/**
 * Northlands Fjord Jumper. Cliff Leaping's longer jumps are description; its Advantage after a jump
 * of 10 feet high or 20 feet long is an AC5e opt-in on attack rolls and Acrobatics or Athletics
 * checks. Safe Diving is the `SafeDiving` check.
 */
export default class FjordJumper extends _PassiveOptins {

  get effectName(): string {
    return "Cliff Leaping";
  }

  get effectDescription(): string {
    return "Advantage on attack rolls and Dexterity (Acrobatics) or Strength (Athletics) checks made after jumping at least 10 feet high or 20 feet long.";
  }

  get optins(): { flag: string; name: string; description: string; keywords?: string }[] {
    const description = "After jumping at least 10 feet high or 20 feet long";
    return [
      { flag: "attack.advantage", name: "Cliff Leaping", description },
      { flag: "skill.advantage", name: "Cliff Leaping", description, keywords: "skill.acr || skill.ath" },
    ];
  }

}
