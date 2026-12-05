import DDBEnricherData from "../data/DDBEnricherData";
import EyeAndHandOfVecna from "./EyeAndHandOfVecna";
import { removeItemCasts, removeItemSpellListEntries, setItemCastCharges } from "./_ItemActivities";

/**
 * The Hand of Vecna on its own: its spells cost their printed charges at DC 18, which DDB's 2024 item
 * spells leave free, and Icy Touch adds 2d8 Cold damage to melee attacks with the hand or a weapon it
 * holds. The powers that need both the Eye and the Hand attuned (Wish, the pair's touch power,
 * Regeneration) sit on the Eye, so the Hand casts no Wish and the parser's save, which merged the
 * pair's touch with Icy Touch's dice and spent a charge, is dropped.
 */
export default class HandOfVecna extends DDBEnricherData {

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [EyeAndHandOfVecna.icyTouchEffect()];
  }

  override async cleanup(): Promise<void> {
    setItemCastCharges(this.data, EyeAndHandOfVecna.HAND_SPELLS.map(([spell, charges]) => ({ spell, charges, dc: 18 })));
    removeItemCasts(this.data, ["Wish"]);
    removeItemSpellListEntries(this, ["Wish"]);
  }

}
