import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature } from "./_ItemActivities";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Spiritwalker Breastplate (The Griffon's Saddlebag: Book Two): once per dawn (DDB's use), when you
 * drop to 0 hit points your spirit leaves your body for up to 1 minute or until you regain
 * consciousness (Spirit Walk). Damage gives you no death save failures, and only damage on one turn
 * equal to your hit point maximum kills you; your death saves need 1 more for every 5 feet the spirit
 * is from your body. The spirit flies 30 feet and hovers, stays within 30 feet of the body, can only
 * move and Help, and is immune to all damage, until turned (an effect describing it, moved by hand).
 */
export default class SpiritwalkerBreastplate extends DDBEnricherData {

  static WALK = "Spirit Walk";

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature(SpiritwalkerBreastplate.WALK, {
        activationType: "special",
        condition: "You drop to 0 hit points while wearing the armor: your spirit leaves your body until you regain consciousness",
        charges: "1",
        duration: activityDuration({ units: "minute", value: "1" }),
        effects: true,
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    // a tracker only: the body is unconscious (no movement), and the spirit's flight is moved by hand
    return [{
      name: "Spiritwalker Breastplate: Spirit Walk",
      activityMatch: SpiritwalkerBreastplate.WALK,
      changes: [],
      options: {
        transfer: false,
        durationSeconds: 60,
        description: "Your ghostly spirit has your senses, a flying speed of 30 feet and can hover, but can only move and take the Help action, and must stay within 30 feet of your body. It is incorporeal and immune to all damage. Damage doesn't cause death saving throw failures, and you die from damage only if the damage on one turn equals or exceeds your hit point maximum. The number you need on a death saving throw rises by 1 for every 5 feet the spirit is from your body at the start of your turn. An effect that turns undead sends the spirit back and ends this early.",
      },
    }];
  }

}
