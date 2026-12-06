import DDBEnricherData from "../data/DDBEnricherData";
import { setItemCastDetails } from "./_ItemActivities";

/**
 * Scale of Kethelrax (Frontiers of Eberron: Quickstone): DDB's dagger, focus and at-will Fire Bolt
 * stand. A hit can deal Fire instead of Piercing damage, so the base damage offers both. The Fire
 * Bolt's ability (Intelligence, Wisdom or Charisma, chosen on attunement) is set by hand on the
 * cast's spellcasting ability, which its activation condition says.
 */
export default class ScaleOfKethelrax extends DDBEnricherData {

  override get override(): IDDBOverrideData {
    return { data: { system: { damage: { base: { types: ["piercing", "fire"] } } } } };
  }

  override async cleanup(): Promise<void> {
    setItemCastDetails(this.data as { system?: { activities?: Record<string, I5eActivity> } }, {
      "Fire Bolt": {
        activation: {
          type: "action",
          value: 1,
          condition: "Uses Intelligence, Wisdom or Charisma, chosen when you attune: set this cast's spellcasting ability to match",
        },
      },
    });
  }

}
