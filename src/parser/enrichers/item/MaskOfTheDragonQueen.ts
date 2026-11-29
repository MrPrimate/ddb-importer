import _DragonMask from "./_DragonMask";

/**
 * Mask of the Dragon Queen: the five masks' Damage Absorption, five uses of Legendary Resistance,
 * and any one mask's properties, so each color's own property is here.
 */
export default class MaskOfTheDragonQueen extends _DragonMask {
  legendaryResistances = 5;

  properties: _DragonMask["properties"] = ["lingeringShock", "dragonFire", "wintersFury"];
}
