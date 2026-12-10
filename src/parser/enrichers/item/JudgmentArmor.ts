import DDBEnricherData from "../data/DDBEnricherData";
import { setItemCastDetails } from "./_ItemActivities";
import { durationPatch } from "../data/ActivityShapes";

/**
 * Judgment Armor (World of Warcraft): while worn you are under the effects of Detect Evil and Good
 * and Protection from Evil and Good, with no Concentration required: DDB's casts, without
 * Concentration and lasting while you wear the armor, with Protection from Evil and Good's benefit as
 * a transfer effect (the cast spell's own effect ends after 10 minutes). A paladin extends
 * Protection from Evil and Good to creatures of their choice in their Aura of Protection: by hand.
 */
export default class JudgmentArmor extends DDBEnricherData {

  static PROTECTED_FROM: TCreatureTypes[] = ["aberration", "celestial", "elemental", "fey", "fiend", "undead"];

  // the cast spell's own effect lasts its 10 minutes, so the lasting protection is the armor's own,
  // as the spell enricher builds it (attackers of the types have Disadvantage under AC5e)
  override get effects(): IDDBEffectHint[] {
    const typeCondition = JudgmentArmor.PROTECTED_FROM
      .map((type) => `rollingActor.creatureType.includes('${type}')`)
      .join(" || ");
    return [
      {
        name: "Judgment Armor: Protection from Evil and Good",
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eChange(typeCondition, 20, "flags.automated-conditions-5e.grants.attack.disadvantage"),
        ],
        options: {
          transfer: true,
          description: "While you wear the armor: Aberrations, Celestials, Elementals, Fey, Fiends and Undead have Disadvantage on attack rolls against you, and can't charm, frighten or possess you.",
        },
      },
    ];
  }

  override async cleanup(): Promise<void> {
    const details = {
      ignoreProperties: ["concentration"],
      activation: { type: "special" as const, value: null, condition: "While you wear the armor, you are under the spell's effects" },
      duration: durationPatch({ units: "perm" as const, value: "", special: "While you wear the armor" }),
    };
    setItemCastDetails(this.data as { system?: { activities?: Record<string, I5eActivity> } }, {
      "Detect Evil and Good": details,
      "Protection from Evil and Good": details,
    });
  }

}
