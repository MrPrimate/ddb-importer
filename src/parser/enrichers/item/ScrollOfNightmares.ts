import DDBEnricherData from "../data/DDBEnricherData";
import { damagePatch, feetRange } from "../data/ActivityShapes";

/**
 * Scroll of Nightmares (The Griffon's Saddlebag: Book Two): reading it (an action, destroying it)
 * forces up to 10 creatures of your choice you can see within 60 feet to make a DC 15 Wisdom save,
 * taking 5d10 psychic and becoming frightened of you for 1 minute or until they take damage on a
 * failure, half the damage on a success. DDB's frightened status effect is replaced with one carrying
 * the early end.
 */
export default class ScrollOfNightmares extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      targetType: "creature",
      targetCount: "10",
      noTemplate: true,
      data: {
        range: feetRange("60"),
        damage: damagePatch({ onSave: "half" }),
      } as Partial<I5eActivity>,
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Scroll of Nightmares: Frightened",
        statuses: ["Frightened"],
        options: {
          transfer: false,
          durationSeconds: 60,
          description: "Frightened of the scroll's reader for 1 minute, or until it takes damage.",
        },
        daeSpecialDurations: ["isDamaged"],
      },
    ];
  }

  override get clearAutoStatusEffect(): boolean {
    return true;
  }

}
