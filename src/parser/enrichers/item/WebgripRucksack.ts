import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Webgrip Rucksack (The Griffon's Saddlebag: Book One): a spiderskin bag holding up to 8 cubic feet or
 * 80 pounds (a volume and weight capacity, which DDB leaves unset). It is a container, which has no
 * activities in dnd5e, so its Disadvantage on others' Sleight of Hand checks to steal from it and
 * Strength checks to wrench it away, and its Magic action to remove the straps, are description only.
 */
export default class WebgripRucksack extends DDBEnricherData {

  override get override(): IDDBOverrideData {
    return {
      data: {
        system: {
          capacity: {
            volume: { value: 8, units: "cubicFoot" },
            weight: { value: 80, units: "lb" },
          },
        },
      } as IDDBOverrideData["data"],
    };
  }

}
