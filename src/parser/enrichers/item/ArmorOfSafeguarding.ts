import DDBEnricherData from "../data/DDBEnricherData";
import { finishOwnUseCasts, ownUseCasts } from "./_ItemActivities";

/**
 * Armor of Safeguarding (Bigby Presents: Glory of the Giants), the root and its four armors (the
 * hint): while you wear it, your hit point maximum increases by 10 + your level. Invoking the rune
 * casts beacon of hope once per dawn, lasting 1 minute without concentration.
 */
export default class ArmorOfSafeguarding extends DDBEnricherData {

  static CASTS = [{
    spell: "Beacon of Hope",
    duration: { value: "1", units: "minute" as const, special: "" },
    ignoreProperties: ["concentration"],
  }];

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return ownUseCasts(this, ArmorOfSafeguarding.CASTS);
  }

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
