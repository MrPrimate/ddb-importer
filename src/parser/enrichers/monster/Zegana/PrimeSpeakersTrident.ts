import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/**
 * The trident's hit sets off a thunderous boom that every creature in a cube makes a save against.
 * The parser folds the boom's thunder damage and cube into the attack as well, so the attack is
 * put back to its own hit on one target and the boom stays the save. The extra die underwater is
 * left to the GM.
 */
export default class PrimeSpeakersTrident extends _MonsterFeatureSupport {

  get hasBoom(): boolean {
    return (/\bthe trident emits a thunderous boom\b/i).test(this.text);
  }

  override async cleanup(): Promise<void> {
    if (!this.hasBoom) return;
    const attack = this.activities.find((activity) => activity.type === "attack");
    const save = this.activities.find((activity) => activity.type === "save");
    if (!attack || !save) return;
    attack.damage = { ...attack.damage, includeBase: true, parts: [] };
    attack.target = _MonsterFeatureSupport.targetWith({ type: "creatureOrObject", count: "1" });
    // the display profile of an area the attack does not place
    attack.behaviors = [];
  }

}
