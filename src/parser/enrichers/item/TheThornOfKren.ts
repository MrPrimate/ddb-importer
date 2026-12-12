import DDBEnricherData from "../data/DDBEnricherData";
import { actionActivation, attackPatch, damagePatch, targetPatch } from "../data/ActivityShapes";

/**
 * The Thorn of Kren: +2 to attack and damage rolls with unarmed strikes and natural melee weapons
 * while attuned (unarmed-only roll bonuses, the Demon Armor idiom), and a Bite natural weapon that
 * uses Strength or Dexterity. The parser keeps the attunement and frenzy saves and the
 * Perception/Survival advantage effect.
 */
export default class TheThornOfKren extends DDBEnricherData {

  // Bite sits beside the parsed attunement and frenzy saves rather than replacing them
  override get keepParsedActivities(): boolean {
    return true;
  }

  // touching the thorn forces the DC 18 attunement save, so that save is usable before the item is attuned;
  // the curse's frenzy save only applies while attuned
  override get activity(): IDDBActivityData | null {
    const dc = foundry.utils.getProperty(this.ddbEnricher.originalActivity ?? {}, "save.dc.formula");
    if (String(dc) !== "18") return null;
    return {
      requireMagic: false,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: {
          name: "Bite",
          type: DDBEnricherData.ACTIVITY_TYPES.ATTACK,
        },
        build: {
          generateAttack: true,
          generateDamage: true,
          generateActivation: true,
          generateConsumption: false,
          generateTarget: true,
          generateRange: true,
          activationOverride: actionActivation("Or as a Bonus Action on each of your turns"),
          targetOverride: targetPatch({
            type: "creature",
            count: "1",
            choice: false,
            special: "",
          }),
        },
        overrides: {
          noConsumeTargets: true,
          noeffect: true,
          rangeType: "ft",
          rangeValue: 5,
          data: {
            attack: attackPatch({
              // Strength or Dexterity; the +2 arrives through the unarmed roll bonus below
              bonus: "max(@abilities.str.mod, @abilities.dex.mod) + @prof",
              flat: true,
              type: "melee",
              classification: "unarmed",
            }),
            damage: damagePatch({
              includeBase: false,
              parts: [
                DDBEnricherData.basicDamagePart({
                  number: 1,
                  denomination: 8,
                  bonus: "max(@abilities.str.mod, @abilities.dex.mod)",
                  types: ["piercing"],
                }),
              ],
            }),
          },
        },
      },
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Vicious Nature",
        changes: [
          DDBEnricherData.ChangeHelper.ruleBonusChange("attack", "2", {
            conditions: DDBEnricherData.ChangeHelper.UNARMED_FILTER,
          }),
          DDBEnricherData.ChangeHelper.ruleBonusChange("damage", "2", {
            conditions: DDBEnricherData.ChangeHelper.UNARMED_FILTER,
          }),
        ],
        options: {
          transfer: true,
          durationSeconds: null,
          expiry: null,
          description: "+2 to attack and damage rolls with unarmed strikes and natural melee weapons while attuned. Does not stack with bonuses from other magic items.",
        },
      },
    ];
  }

}
