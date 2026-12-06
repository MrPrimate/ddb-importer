import DDBEnricherData from "../../data/DDBEnricherData";
import _SaveAdvantageVsCondition from "./_SaveAdvantageVsCondition";

/**
 * Sure-Footed: Advantage on saves against effects that would knock the creature Prone, limited to
 * Strength and Dexterity saves when the text says so. A check against being knocked Prone, or a
 * save against being moved against its will, has nothing AC5e can recognise, so those are opt-ins.
 */
export default class SureFooted extends _SaveAdvantageVsCondition {

  get text(): string {
    return (this.ddbParser?.strippedHtml ?? "").replace(/\s+/g, " ");
  }

  override get saveAdvantageStatuses(): string[] {
    return ["prone"];
  }

  override get saveAdvantageAbilities(): string[] {
    return (/Strength and Dexterity saving throws/i).test(this.text) ? ["str", "dex"] : [];
  }

  override get saveAdvantageLabel(): string {
    return this.saveAdvantageAbilities.length > 0
      ? "Strength and Dexterity saves against being knocked prone"
      : "saves against being knocked prone";
  }

  override get effects(): IDDBEffectHint[] {
    const effects = super.effects;
    const effect = effects[0];
    if (!effect) return effects;
    const optIn = (key: string, description: string) => DDBEnricherData.ChangeHelper.ac5eChange(
      `optin; true; name=${this.name}; description=${description}`,
      20,
      `flags.automated-conditions-5e.${key}.advantage`,
    );
    if ((/ability checks/i).test(this.text)) {
      effect.ac5eChanges?.push(optIn("check", "Check against being knocked prone"));
    }
    if ((/moved against/i).test(this.text)) {
      effect.ac5eChanges?.push(optIn("save", "Save against being moved against its will"));
    }
    return effects;
  }

}
