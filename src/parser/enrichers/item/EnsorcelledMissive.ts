import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Ensorcelled Missive (Arcana Unleashed, and the "(DMAU)" play-along reprint): a Magic action seals
 * the written sheet with a word or phrase. The official item's Use Scroll utility: an action on
 * yourself, instantaneous, no target (the parse targeted a creature). The garbled script for anyone
 * unsealing it without the phrase is text.
 */
export default class EnsorcelledMissive extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Use Scroll",
      activationType: "action",
      noTemplate: true,
      data: {
        range: { value: null, units: "self", special: "", override: true },
        target: { override: true, prompt: false, affects: { type: "", count: "", choice: false, special: "" } },
        duration: { value: "", units: "inst", special: "", override: true },
      },
    };
  }

}
