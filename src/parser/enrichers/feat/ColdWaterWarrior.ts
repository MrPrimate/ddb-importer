import _PassiveOptins from "./_PassiveOptins";

/** Northlands Cold Water Warrior: Water Combatant is an AC5e Initiative opt-in; the rest is description. */
export default class ColdWaterWarrior extends _PassiveOptins {

  get effectName(): string {
    return "Water Combatant";
  }

  get effectDescription(): string {
    return "Advantage on Initiative if you begin combat at least partially submerged in a body of water.";
  }

  get optins(): { flag: string; name: string; description: string; keywords?: string }[] {
    return [
      { flag: "initiative.advantage", name: "Water Combatant", description: "You begin combat at least partially submerged" },
    ];
  }

}
