import HolyAvenger from "./HolyAvenger";

/**
 * Nepenthe (Van Richten's Guide to Ravenloft): a +3 longsword (DDB's modifier) whose extra 2d10
 * radiant against fiends and undead is DDB's "Restriction:" attack with the weapon damage, and
 * whose drawn-sword aura (10 feet, 30 for a 17th-level paladin) gives you and friendly creatures
 * Advantage on saves against spells and other magical effects, as the Holy Avenger's. The
 * sentience is text.
 */
export default class Nepenthe extends HolyAvenger {

  override get auraName(): string {
    return "Nepenthe Aura";
  }

  // "spells and other magical effects": magical items and features as well as spells
  override get ac5eSaveCondition(): string {
    return "isSpell || isMagical";
  }

  override get auraOwner(): string {
    return "Nepenthe";
  }

}
