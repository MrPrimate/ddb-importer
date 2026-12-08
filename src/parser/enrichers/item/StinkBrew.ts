import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Stink Brew (Obojima: Tales from the Tall Grass): after you drink it, every other creature within 15
 * feet of you makes a DC 13 Constitution save or can't willingly move closer to you, for 1d4 rounds;
 * one that comes within 15 feet later saves then. Drink is the save in a 15-foot emanation (the parse
 * targeted a touched creature for a round with no count), rolling the rounds; a failed save applies
 * Repelled by the Stink, removed by hand when the rounds are up.
 */
export default class StinkBrew extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Drink",
      overrideTarget: true,
      activationCondition: "Each other creature within 15 feet of you; one that moves within 15 feet later saves then",
      data: {
        range: { value: null, units: "self", special: "", override: true },
        target: {
          override: true,
          affects: { type: "creature", count: "", choice: false, special: "Each other creature within 15 feet of you" },
          template: { contiguous: false, type: "radius", size: "15", units: "ft", count: "1" },
        },
        roll: { formula: "1d4", name: "Rounds", prompt: false, visible: true },
        duration: { value: "", units: "spec", special: "1d4 rounds (click Rounds on the card)", override: true },
      } as Partial<I5eActivity>,
    };
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Repelled by the Stink",
        options: {
          transfer: false,
          durationSeconds: null,
          description: "You can't willingly move closer to the creature that drank the Stink Brew, for the 1d4 rounds its smell lasts.",
        },
      },
    ];
  }

}
