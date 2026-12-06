import _SimpleUtility from "./_SimpleUtility";

/**
 * Charlatan's Gloves (Exploring Eberron): a Magic action produces an illusory image in the palm of
 * your hand for 1 minute, ending early if your Concentration ends; a creature that studies it sees
 * through it on an Intelligence (Investigation) check contested by your Charisma (Deception)
 * (described). DDB's parse targeted a creature.
 */
export default class CharlatansGloves extends _SimpleUtility {

  get utilityName(): string {
    return "Palm Illusion";
  }

  get utilityActivation(): { type: TActivationCost; condition: string } {
    return { type: "action", condition: "While wearing the gloves: an illusory image that fits in the palm of your hand, with no sound, light or smell; it lasts while you concentrate, as if on a spell" };
  }

  override get utilityDuration(): I5eActivityDuration {
    return { value: "1", units: "minute", special: "Or until your Concentration ends", concentration: true, override: true } as I5eActivityDuration;
  }

}
