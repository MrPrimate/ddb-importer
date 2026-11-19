import _PassiveOptins from "./_PassiveOptins";

/** Northlands Hardiness: Cold Weather Resilience is an AC5e save opt-in; Inexhaustible is description. */
export default class NorthlandsHardiness extends _PassiveOptins {

  get effectName(): string {
    return "Cold Weather Resilience";
  }

  get effectDescription(): string {
    return "Advantage on saving throws against extreme cold, and against Cold damage if you have Resistance to Cold damage.";
  }

  get optins(): { flag: string; name: string; description: string; keywords?: string }[] {
    return [
      { flag: "save.advantage", name: "Cold Weather Resilience", description: "Against extreme cold (or Cold damage if you resist it)" },
    ];
  }

}
