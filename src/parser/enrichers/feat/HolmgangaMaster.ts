import _PassiveOptins from "./_PassiveOptins";

/** Northlands Holmganga Master: Battle Primed is an AC5e Initiative opt-in; Duel Intimidation is the `DuelIntimidation` action. */
export default class HolmgangaMaster extends _PassiveOptins {

  get effectName(): string {
    return "Battle Primed";
  }

  get effectDescription(): string {
    return "Advantage on Initiative at the start of a holmganga or other duel.";
  }

  get optins(): { flag: string; name: string; description: string; keywords?: string }[] {
    return [
      { flag: "initiative.advantage", name: "Battle Primed", description: "At the start of a holmganga or other duel" },
    ];
  }

}
