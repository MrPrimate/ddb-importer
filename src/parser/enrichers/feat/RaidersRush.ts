import _PassiveOptins from "./_PassiveOptins";

/** Northlands Raider's Rush: an AC5e attack opt-in once you have moved 15 feet and stopped within 5 feet of an ally next to the target. */
export default class RaidersRush extends _PassiveOptins {

  get effectName(): string {
    return "Raider's Rush";
  }

  get effectDescription(): string {
    return "Advantage on attack rolls against a creature within 5 feet of one of your allies if you moved at least 15 feet and stopped within 5 feet of that ally.";
  }

  get optins(): { flag: string; name: string; description: string; keywords?: string }[] {
    return [
      { flag: "attack.advantage", name: "Raider's Rush", description: "You moved 15 feet and stopped within 5 feet of an ally next to the target" },
    ];
  }

}
