import _PassiveOptins from "./_PassiveOptins";

/** Northlands Cold Plunge Training: AC5e opt-ins for saves against extreme cold and Athletics to swim, both while in water. Arctic Dive is description. */
export default class ColdPlungeTraining extends _PassiveOptins {

  get effectName(): string {
    return "Cold Water Training";
  }

  get effectDescription(): string {
    return "While in water, Advantage on saving throws against extreme cold and on Strength (Athletics) checks to swim.";
  }

  get optins(): { flag: string; name: string; description: string; keywords?: string }[] {
    return [
      { flag: "save.advantage", name: "Cold Water Training", description: "Against extreme cold while in water" },
      { flag: "skill.advantage", name: "Cold Water Training", description: "To swim", keywords: "skill.ath" },
    ];
  }

}
