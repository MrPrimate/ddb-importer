import DDBEnricherData from "../data/DDBEnricherData";
import { itemUses } from "./_ItemActivities";

/**
 * Potion of Plumage: Immunity to falling damage for 10 minutes once drunk (dnd5e 6.1 `falling`
 * trait). A record with no uses of its own (Dr Dhrolin's Dictionary of Dinosaurs files it as a
 * trinket) gets one, which drinking spends.
 */
export default class PotionOfPlumage extends DDBEnricherData {

  get hasOwnUses(): boolean {
    return Boolean((this.data.system as { uses?: { max?: string | number | null } } | undefined)?.uses?.max);
  }

  override get activity(): IDDBActivityData | null {
    return this.hasOwnUses ? null : { addItemConsume: true };
  }

  override get override(): IDDBOverrideData | null {
    return this.hasOwnUses ? null : itemUses(this, "1");
  }

  override get effects(): IDDBEffectHint[] {
    const changes = DDBEnricherData.ChangeHelper.fallingDamageChanges("You have Immunity to falling damage.");
    if (changes.length === 0) return [];
    return [
      {
        name: "Plumage",
        options: {
          transfer: false,
          durationSeconds: 600,
          description: "Immunity to falling damage, and you glide 1 foot horizontally for every 1 foot you descend while falling.",
        },
        changes,
      },
    ];
  }

}
