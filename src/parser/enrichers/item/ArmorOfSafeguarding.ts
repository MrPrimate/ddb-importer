import DDBEnricherData from "../data/DDBEnricherData";
import { finishOwnUseCasts } from "./_ItemActivities";
import { durationPatch } from "../data/ActivityShapes";

/**
 * Armor of Safeguarding (Bigby Presents: Glory of the Giants), the root and its four armors (the
 * hint): while you wear it, your hit point maximum increases by 10 + your level. Invoking the rune
 * casts beacon of hope once per dawn, lasting 1 minute without concentration (the cast is DDB's item
 * spell or the one read from the description).
 */
export default class ArmorOfSafeguarding extends DDBEnricherData {

  static CASTS = [{
    spell: "Beacon of Hope",
    duration: durationPatch({ units: "minute" as const, value: "1", special: "" }),
    ignoreProperties: ["concentration"],
  }];

  override get effects(): IDDBEffectHint[] {
    return [{
      name: "Armor of Safeguarding",
      changes: [DDBEnricherData.ChangeHelper.unsignedAddChange("10 + @details.level", 20, "system.attributes.hp.bonuses.overall")],
      options: { transfer: true, description: "Your hit point maximum increases by 10 + your level." },
    }];
  }

  override async cleanup(): Promise<void> {
    finishOwnUseCasts(this, ArmorOfSafeguarding.CASTS);
  }

  override get override(): IDDBOverrideData {
    return { retainActivityUseSpent: true };
  }

}
