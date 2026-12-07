import DDBEnricherData from "../../data/DDBEnricherData";
import BasicActions from "./BasicActions";

/**
 * Two wordings share the name: "can take the Hide action as a bonus action", which extending
 * BasicActions builds as the Hide check, and "has advantage on (Dexterity) Stealth checks made in
 * dim light or (total) darkness", which AC5e reads from the roller's light level. A roll with no
 * token has no light level and gets no advantage.
 */
export default class Skulker extends BasicActions {

  get #darkStealth(): boolean {
    const text = (this.ddbParser?.strippedHtml ?? "").replace(/\s+/g, " ");
    return (/\badvantage on (?:Dexterity \()?Stealth\)? checks made in dim light (?:or|and) (?:total )?darkness\b/i).test(text);
  }

  override get effects(): IDDBEffectHint[] {
    const effects = super.effects;
    if (!this.#darkStealth) return effects;
    return [
      ...effects,
      {
        options: {
          transfer: true,
          description: "Advantage on Dexterity (Stealth) checks made in dim light or darkness.",
        },
        name: this.name,
        ac5eOnly: true,
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eChange(
            "skill.ste && (rollingActor.lightLevel.dim || rollingActor.lightLevel.darkness)",
            20,
            "flags.automated-conditions-5e.skill.advantage",
          ),
        ],
      },
    ];
  }

}
