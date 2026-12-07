import DDBEnricherData from "../data/DDBEnricherData";
import { castFallbacks, dropCastFallbacks, itemCastSpellName, itemFeature, offMidiHitPath } from "./_ItemActivities";

/**
 * Staff of the Mirage (The Griffon's Saddlebag: Book One, attunement by a Wizard): 10 charges, 1d6 + 4 back
 * at dawn, casting disguise self (1), hallucinatory terrain (4), invisibility (2), mirror image (2), mislead
 * (5) or silent image (1) (DDB's casts) at your spell save DC + 2. dnd5e carries a cast's save DC onto the
 * spell's save and summon activities only, and these spells test their illusions with checks against the
 * caster's DC, so each cast's activation condition states the +2 as well. Expending the last charge calls
 * for a d20, a 1 losing the staff (Last Charge).
 */
export default class StaffOfTheMirage extends DDBEnricherData {

  static CONDITION = "+2 to the spell's save DC, including the DC of checks to see through its illusions";

  static CASTS = [
    { spell: "Disguise Self", charges: 1 },
    { spell: "Hallucinatory Terrain", charges: 4, activationType: "minute" as TActivationCost, activationValue: 10 },
    { spell: "Invisibility", charges: 2 },
    { spell: "Mirror Image", charges: 2 },
    { spell: "Mislead", charges: 5 },
    { spell: "Silent Image", charges: 1 },
  ];

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      ...castFallbacks(StaffOfTheMirage.CASTS.map((cast) => ({ ...cast, condition: StaffOfTheMirage.CONDITION }))).map(offMidiHitPath),
      offMidiHitPath(itemFeature("Last Charge", {
        condition: "You expend the staff's last charge: on a 1, it vanishes and is lost",
        roll: { formula: "1d20", name: "Last Charge" },
      })),
    ];
  }

  // dnd5e evaluates the cast spell's save formula against the caster, so the +2 rides their own DC
  override async cleanup(): Promise<void> {
    for (const activity of Object.values(this.data.system?.activities ?? {}) as I5eActivity[]) {
      if (activity.type !== "cast") continue;
      foundry.utils.setProperty(activity, "spell.challenge", { save: "@attributes.spell.dc + 2", attack: null, override: true });
      // an overridden activation replaces the spell's, so each keeps its own casting time
      const minutes = itemCastSpellName(activity) === "Hallucinatory Terrain";
      foundry.utils.setProperty(activity, "activation", {
        type: minutes ? "minute" : "action",
        value: minutes ? 10 : 1,
        condition: StaffOfTheMirage.CONDITION,
        override: true,
      });
    }
    dropCastFallbacks(this, StaffOfTheMirage.CASTS.map((cast) => cast.spell));
  }

}
