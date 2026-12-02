import WroughtArmor from "./_WroughtArmor";

/** Gloomwrought Armor (The Book of Many Things), every armor record: frightened saves; calm emotions. */
export default class GloomwroughtArmor extends WroughtArmor {

  get condition(): string {
    return "frightened";
  }

  get spell(): string {
    return "Calm Emotions";
  }

}
