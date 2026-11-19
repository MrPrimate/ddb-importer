import _PassiveOptins from "./_PassiveOptins";

/** Northlands Fisher: Boat Familiarity is an AC5e opt-in on checks to operate water vehicles. Survival comes from DDB. */
export default class Fisher extends _PassiveOptins {

  get effectName(): string {
    return "Boat Familiarity";
  }

  get effectDescription(): string {
    return "Advantage on D20 Tests made to operate water vehicles.";
  }

  get optins(): { flag: string; name: string; description: string; keywords?: string }[] {
    return [
      { flag: "check.advantage", name: "Boat Familiarity", description: "To operate a water vehicle" },
    ];
  }

}
