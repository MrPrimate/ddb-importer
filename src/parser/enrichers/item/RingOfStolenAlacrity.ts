import DDBEnricherData from "../data/DDBEnricherData";
import { feetRange, instantDuration, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Ring of Stolen Alacrity (The Griffon's Saddlebag: Book Two): if you aren't surprised, your reaction
 * when you roll initiative makes one creature you can see within 30 feet that rolled initiative make a
 * DC 13 Charisma save or swap initiative totals with you (a willing creature can fail). Without the
 * initiative order shared, choose up to three creatures first and learn whether each acts before or
 * after you. Once per dawn (DDB's use). DDB's save keeps its use, with one creature in place of its
 * 30-foot area.
 */
export default class RingOfStolenAlacrity extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Steal Alacrity",
      activationType: "reaction",
      activationCondition: "When you roll for initiative and aren't surprised, after you know the initiative order (if the GM shares it) but before any creature takes its turn: spin the ring and speak its command word. A willing creature can choose to fail; on a failure it swaps its initiative total with yours (by hand). If the GM doesn't share the order, choose up to three creatures within 30 feet that rolled initiative, learn whether each acts before or after you, then pick one of them to make the save",
      overrideActivation: true,
      noTemplate: true,
      data: {
        range: feetRange("30"),
        target: targetPatch({
          type: "creature",
          count: "1",
          choice: false,
          special: "A creature you can see that also rolled initiative",
          template: templatePatch({ count: "", contiguous: false, type: "", size: "", units: "ft" }),
          override: true,
        }),
        duration: instantDuration(),
      } as Partial<I5eActivity>,
    };
  }

}
