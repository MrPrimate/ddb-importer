import _ReloadFirearm from "./_ReloadFirearm";

/**
 * Heliana's Guide to Monster Hunting: Part 1's magitech firearms (blunderbuss, musket, pistol,
 * revolver, rifle): shots from DDB's Reload property (1, 2 or 6), then reload. A costlier model's
 * larger magazine (up to 6) is the item's uses maximum, set by hand.
 */
export default class MagitechFirearm extends _ReloadFirearm {

  capacity = 1;

}
