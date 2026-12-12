import DDBEnricherData from "../data/DDBEnricherData";
import { attackPatch, damagePatch, durationPatch, rangePatch } from "../data/ActivityShapes";

/**
 * Heliana's Blade Barrier, the "Blade Barrier: Whirl Additional Features" DDB action: using the
 * Whirl special bonus action with a twinblade grants an extra melee attack with a d4 damage die,
 * and until the start of your next turn creatures entering your reach, or attacking you in it,
 * provoke opportunity attacks. The extra attack uses the primary attack's ability; a feat attack
 * cannot follow the weapon's finesse choice, so there is one attack per ability.
 */
export default class BladeBarrierWhirlAdditionalFeatures extends DDBEnricherData {

  static ABILITIES: { key: T5eActivityAttackAbility; name: string }[] = [
    { key: "str", name: "Strength" },
    { key: "dex", name: "Dexterity" },
  ];

  override get activity(): IDDBActivityData {
    return {
      name: "Whirl",
      activationType: "special",
      activationCondition: "You use the Whirl special bonus action with a twinblade",
      targetType: "self",
      data: {
        duration: durationPatch({ units: "spec", special: "Until the start of your next turn", override: true }),
      },
    };
  }

  #attack(ability: { key: T5eActivityAttackAbility; name: string }): IDDBAdditionalActivity {
    return {
      init: {
        name: `Whirl Attack (${ability.name})`,
        type: DDBEnricherData.ACTIVITY_TYPES.ATTACK,
      },
      build: {
        generateAttack: true,
        generateDamage: true,
        generateRange: true,
        generateTarget: true,
        generateActivation: true,
      },
      overrides: {
        activationType: "special",
        activationCondition: "You use the Whirl special bonus action with a twinblade",
        targetType: "creature",
        targetCount: 1,
        noeffect: true,
        data: {
          range: rangePatch({ units: "ft", value: 5, override: true }),
          duration: durationPatch({ units: "inst", override: true }),
          attack: attackPatch({ ability: ability.key, type: "melee", classification: "weapon" }),
          damage: damagePatch({
            parts: [
              DDBEnricherData.basicDamagePart({ number: 1, denomination: 4, bonus: "@mod", types: ["slashing"] }),
            ],
          }),
        },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return BladeBarrierWhirlAdditionalFeatures.ABILITIES.map((ability) => this.#attack(ability));
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Blade Barrier",
        activityMatch: "Whirl",
        options: {
          expiry: "sourceStart",
          description: "Until the start of your next turn, other creatures provoke an opportunity attack from you when they enter your reach or make a melee attack against you while within your reach.",
        },
      },
    ];
  }

}
