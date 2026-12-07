import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Tethervine Quiver (The Griffon's Saddlebag: Book One): a quiver holding up to 20 Arrows or Bolts (a
 * count capacity, which DDB leaves unset). It is a container, which has no activities in dnd5e, so the
 * vine's Bonus Action tether and retraction are description only.
 */
export default class TethervineQuiver extends DDBEnricherData {

  override get override(): IDDBOverrideData {
    return {
      data: { system: { capacity: { count: 20 } } } as IDDBOverrideData["data"],
    };
  }

}
