import SRDSummonItem from "./SRDSummonItem";

/**
 * Mourningsteel Ghost Candle (The Griffon's Saddlebag: Book Two): while you hold the lit candle and
 * are attuned, will-o'-wisps ignore you unless threatened. Once per dusk an action casts blink from it
 * (DDB's cast, spending the item's dusk use). While the spell lasts, each time you vanish to the
 * Ethereal Plane a will-o'-wisp under your mental command appears in your space (the SRD summon
 * table's entry), acting right after you; at 0 hit points it vanishes and you return early within 10
 * feet. DDB's utility, an action with a 10-foot area, is replaced.
 */
export default class MourningsteelGhostCandle extends SRDSummonItem {

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return (super.additionalActivities ?? []).map((summon) => {
      foundry.utils.setProperty(summon, "build.activationOverride", {
        type: "special",
        value: null,
        condition: "While the candle's blink lasts, whenever you vanish from your current plane: a will-o'-wisp appears in your space, takes its turn right after yours and obeys your mental commands (no action required). If it drops to 0 hit points it vanishes and you return early to an unoccupied space you can see within 10 feet of where you vanished",
      });
      // the blink cast spends the candle's dusk use
      foundry.utils.setProperty(summon, "overrides.noConsumeTargets", true);
      return summon;
    });
  }

}
