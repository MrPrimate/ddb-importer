import DDBEnricherData from "../data/DDBEnricherData";

/**
 * LotR Dour-Handed: +1 to weapon damage rolls made with Strength. DDB's melee weapon damage
 * modifier became melee and ranged weapon damage bonuses, missing finesse Dexterity attacks and
 * catching ranged Dexterity ones, so a dnd5e rule bonus on the attack's ability replaces it.
 */
export default class DourHanded extends DDBEnricherData {

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Dour-Handed",
        options: {
          transfer: true,
        },
        changes: [
          DDBEnricherData.ChangeHelper.ruleBonusChange("damage", "1", {
            conditions: [
              DDBEnricherData.ChangeHelper.WEAPON_ATTACK_FILTER,
              { k: "roll.ability", o: "exact", v: "str" },
            ],
          }),
        ],
      },
    ];
  }

}
