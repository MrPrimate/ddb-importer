import DDBEnricherData from "../../data/DDBEnricherData";

/**
 * The summoned Grasping Vine's lash. The 2024 vine makes a melee spell attack that damages,
 * pulls and grapples (escape against the spell save DC). The 2014 vine deals no damage: the
 * creature it lashes makes a Dexterity saving throw or is pulled 20 feet toward it.
 */
export default class VineAttack extends DDBEnricherData {
  override get type(): IDDBActivityType | null {
    return this.is2014 ? DDBEnricherData.ACTIVITY_TYPES.SAVE : DDBEnricherData.ACTIVITY_TYPES.ATTACK;
  }

  override get activity(): IDDBActivityData {
    if (this.is2014) {
      return {
        name: "Lash",
        targetType: "creature",
        activationType: "bonus",
        noeffect: true,
        data: {
          range: {
            units: "ft",
            value: "30",
          },
          save: {
            ability: ["dex"],
            dc: {
              calculation: "spellcasting",
              formula: "",
            },
          },
          damage: {
            onSave: "none",
            parts: [],
          },
        },
      };
    }
    return {
      targetType: "creature",
      activationType: "bonus",
      data: {
        range: {
          units: "ft",
          value: "30",
        },
        attack: {
          ability: "",
          type: {
            value: "melee",
            classification: "spell",
          },
        },
        damage: {
          parts: [
            DDBEnricherData.basicDamagePart({
              types: ["bludgeoning"],
            }),
          ],
        },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.is2014) return [];
    return [
      {
        init: {
          name: "Escape Check",
          type: DDBEnricherData.ACTIVITY_TYPES.CHECK,
        },
        build: {
          generateCheck: true,
          generateTarget: false,
          generateRange: false,
          checkOverride: {
            "associated": [
              "acr",
              "ath",
            ],
            "ability": "",
            "dc": {
              "calculation": "spellcasting",
              "formula": "",
            },
          },
        },
      },
    ];
  }

  override get effects(): IDDBEffectHint[] {
    if (this.is2014) return [];
    return [
      {
        noCreate: true,
        data: {
          img: "systems/dnd5e/icons/svg/statuses/grappled.svg",
        },
      },
    ];
  }
}
