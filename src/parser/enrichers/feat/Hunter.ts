import _PassiveOptins from "./_PassiveOptins";

/** Northlands Hunter: AC5e opt-ins for Perception and Survival checks to follow or identify tracks, and Stealth checks outdoors. */
export default class Hunter extends _PassiveOptins {

  get effectName(): string {
    return "Hunter";
  }

  get effectDescription(): string {
    return "Advantage on Wisdom (Perception) and Wisdom (Survival) checks to follow or identify tracks, and on Dexterity (Stealth) checks while outdoors.";
  }

  get optins(): { flag: string; name: string; description: string; keywords?: string }[] {
    return [
      { flag: "skill.advantage", name: "Improved Tracking", description: "To follow or identify tracks", keywords: "skill.prc || skill.sur" },
      { flag: "skill.advantage", name: "Greater Stealth", description: "While outdoors", keywords: "skill.ste" },
    ];
  }

}
