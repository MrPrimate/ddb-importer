import _ReloadFirearm from "./_ReloadFirearm";

/**
 * Heliana's Guide to Monster Hunting: Part 1's tommybows (hand, heavy, light): repeating crossbows
 * with Reload in place of Loading. DDB's Reload property carries no count, as the magazine is bought
 * (2 to 6 shots); the item starts at the smallest, 2, and a larger one is the uses maximum set by hand.
 */
export default class Tommybow extends _ReloadFirearm {

  capacity = 2;

}
