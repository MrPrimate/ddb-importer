import DDBEnricherData from "../data/DDBEnricherData";
import { itemCast, itemCheck, itemFeature, itemUses, setItemCastCharges, setItemCastDetails, shippedItemSpellNames } from "./_ItemActivities";

/**
 * Whisper Jar (Acquisitions Incorporated): playing a recording back is an action. Three properties
 * are each once per dawn: Whispered Encyclopedia (rank 2), a bonus action and a DC 15 Intelligence
 * (History) check; Whispered Warnings (rank 3), an action to work as a wand of enemy detection
 * (1 minute, 60 feet); Whispered Arcana (rank 4), an action to cast one of six spells, the item's
 * one use shared between them. The first two get uses of their own.
 */
export default class WhisperJar extends DDBEnricherData {

  static SPELLS = [
    "Detect Evil and Good",
    "Detect Magic",
    "Detect Poison and Disease",
    "Find Traps",
    "Identify",
    "Locate Animals or Plants",
  ];

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const shipped = shippedItemSpellNames(this);
    return [
      itemFeature("Play Back a Recording", { activationType: "action" }),
      itemCheck("Whispered Encyclopedia", {
        ability: "int", skill: "his", dc: "15", self: true, activationType: "bonus", period: "dawn",
        condition: "Ask about a subject; a success plays back a recording on it",
      }),
      itemFeature("Whispered Warnings", {
        activationType: "action",
        period: "dawn",
        condition: "As a wand of enemy detection: the direction to the nearest creature hostile to you",
        range: { value: "60", units: "ft" },
        duration: { value: "1", units: "minute" },
      }),
      ...WhisperJar.SPELLS
        .filter((spell) => !shipped.includes(spell))
        .map((spell) => itemCast(spell, { charges: 1 })),
    ];
  }

  override async cleanup(): Promise<void> {
    const data = this.data as { system?: { activities?: Record<string, I5eActivity> } };
    setItemCastCharges(data, WhisperJar.SPELLS.map((spell) => ({ spell, charges: 1 })));
    // "as an action, you can cast that spell from the jar": Identify too
    const action = { activation: { type: "action" as const, value: 1, condition: "" } };
    setItemCastDetails(data, Object.fromEntries(WhisperJar.SPELLS.map((spell) => [spell, action])));
  }

  // the once-per-dawn use the text gives; DDB's live record can leave it out
  override get override(): IDDBOverrideData {
    return { ...itemUses(this, "1", [{ period: "dawn", type: "recoverAll" }]), retainActivityUseSpent: true };
  }

}
