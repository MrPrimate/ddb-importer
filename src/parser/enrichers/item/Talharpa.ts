import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Talharpa (Northlands Worldbook): a bowed lyre DDB files as gear of subtype "Musical Instrument",
 * which would import as loot. It is a musical instrument tool with no dnd5e base tool of its own.
 */
export default class Talharpa extends DDBEnricherData {

  override get documentStub(): IDDBDocumentStub {
    return {
      documentType: "tool",
      parsingType: "tool",
      systemType: {
        value: "music",
      },
    };
  }

}
