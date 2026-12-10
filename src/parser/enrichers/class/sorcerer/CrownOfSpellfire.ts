import DDBEnricherData from "../../data/DDBEnricherData";
import { rollPatch } from "../../data/ActivityShapes";

export default class CrownOfSpellfire extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.ENCHANT;
  }

  override get activity(): IDDBActivityData {
    return {
      activationType: "special",
      targetType: "self",
      addItemConsume: true,
      activationCondition: "When you use Innate Sorcery",
      name: "Activate Crown of Spellfire",
      data: {
        enchant: {
          self: true,
        },
      },
    };
  }

  getSkeleton(hd: number): IDDBAdditionalActivity {
    return {
      init: {
        name: `Burning Life Force (d${hd})`,
        type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
      },
      build: {
        generateDamage: true,
      },
      overrides: {
        id: "ddbDamageReducti",
        targetType: "self",
        activationType: "special",
        activationCondition: "When you are hit by an attack roll",
        addItemConsume: true,
        data: {
          roll: rollPatch({ formula: `(@scaling)d${hd}`, name: "Damage Reduction" }),
          consumption: {
            spellSlot: true,
            scaling: {
              allowed: true,
              max: "max(1, @abilities.cha.mod)",
            },
            targets: [
              {
                "type": "hitDice",
                "value": "1",
                "target": `d${hd}`,
                "scaling": {
                  "mode": "amount",
                  "formula": "",
                },
              },
            ],
          },
        },
      },
    };
  }

  get hdActivities(): IDDBAdditionalActivity[] {
    const base = [this.getSkeleton(6)] as IDDBAdditionalActivity[];

    const hitDiceSize = this.ddbParser.isMuncher
      ? []
      : (this.ddbParser.ddbCharacter?.source?.ddb?.character.classes ?? [])
        .map((klass) => klass.definition.hitDice)
        .filter((hd) => hd && hd !== 6);

    for (const hd of hitDiceSize) {
      const clone = foundry.utils.duplicate(this.getSkeleton(hd)) as IDDBAdditionalActivity;
      base.push(clone);
    }

    return base;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const results: IDDBAdditionalActivity[] = this.hdActivities as IDDBAdditionalActivity[];
    results.push(
      {
        init: {
          name: "Spell Avoidance",
          type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
        },
        build: {
        },
        overrides: {
          id: "ddbSpellAvoidanc",
          targetType: "self",
          activationType: "special",
          activationCondition: "When you are targeted by a spell that allows a saving throw",
        },
      },
      {
        init: {
          name: "Spend Sorcery Points to Restore Use",
          type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
        },
        build: {
          generateConsumption: true,
          generateTarget: true,
          generateActivation: true,
          generateUtility: true,
          activationOverride: {
            type: "none",
            value: null,
            condition: "",
          },
          consumptionOverride: {
            scaling: { allowed: false, max: "" },
            targets: [
              {
                type: "itemUses",
                target: "",
                value: "-1",
                scaling: { mode: "", formula: "" },
              },
              {
                type: "itemUses",
                value: "5",
                target: "feat:sorcery-points",
                scaling: { mode: "", formula: "" },
              },
            ],
          },
        },
      },
    );
    return results;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Crown of Spellfire (Flight)",
        // a rider stays inert on the feature until the enchantment copies it, and the copy must
        // transfer to reach the actor
        options: { transfer: true },
        changes: [
          DDBEnricherData.ChangeHelper.upgradeChange("60", 2, "system.attributes.movement.speeds.fly"),
          DDBEnricherData.ChangeHelper.overrideChange("true", 2, "system.attributes.movement.hover"),
        ],
        data: {
          _id: "CrownOfSpellfire",
        },
      },
      {
        name: "Crown of Spellfire",
        activityMatch: "Activate Crown of Spellfire",
        type: "enchant",
        data: {
          flags: {
            ddbimporter: {
              activityRiders: this.hdActivities.map((r) => r.overrides?.id ?? "").concat(["ddbSpellAvoidanc"]),
              effectRiders: ["CrownOfSpellfire"],
            },
          },
        },
        changes: [
          DDBEnricherData.ChangeHelper.overrideChange("{} (Active)", 90, "name"),
          DDBEnricherData.ChangeHelper.overrideChange("Disable Crown of Spellfire", 90, "activities[enchant].name"),
          DDBEnricherData.ChangeHelper.overrideChange("[]", 90, "activities[enchant].consumption.targets"),
        ],
      },
    ];

  }

  override get override(): IDDBOverrideData {
    const uses = this._getUsesWithSpent({
      type: "class",
      name: "Infuse Spellfire",
      max: "1",
      period: "lr",
    });
    return {
      data: {
        system: {
          uses,
        },
      },
    };
  }

}
