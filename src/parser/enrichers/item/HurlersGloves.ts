import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Hurler's Gloves (Obojima: Tales from the Tall Grass): while worn, a +2 bonus to damage rolls with
 * thrown weapons (a dnd5e damage rule on thrown attack modes), and the weapons' ranges increase by
 * 15 feet (AC5e's range flag on thrown attacks, or by hand).
 */
export default class HurlersGloves extends DDBEnricherData {

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Hurler's Gloves",
        changes: [
          helper.ruleBonusChange("damage", "2", {
            conditions: [helper.WEAPON_ATTACK_FILTER, { k: "roll.attack.mode", o: "startswith", v: "thrown" }],
          }),
        ],
        ac5eChanges: [
          helper.ac5eChange("short=+15; long=+15; activity.attackMode && activity.attackMode.includes('thrown')", 20, "flags.automated-conditions-5e.range"),
        ],
        options: {
          transfer: true,
          durationSeconds: null,
          expiry: null,
          description: "+2 to damage rolls with thrown weapons, and their normal and long ranges increase by 15 feet (with AC5e applied to range checks, otherwise by hand).",
        },
      },
    ];
  }

}
