import DDBEnricherData from "../data/DDBEnricherData";
import { instantDuration, selfRange, targetPatch } from "../data/ActivityShapes";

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
        range: selfRange(),
        target: targetPatch({ type: "", count: "", choice: false, special: "", prompt: false, override: true }),
        duration: instantDuration(),
      },
    };
  }

}
