import DDBEnricherData from "../../data/DDBEnricherData";
import { damagePatch } from "../../data/ActivityShapes";

export default class FuryOfTheSmall extends DDBEnricherData {


  get useProfDamage(): boolean {
    const description = this.ddbParser.ddbDefinition.description ?? this.ddbParser.ddbDefinition.snippet ?? "";
    return description.toLowerCase().includes("once per turn");
  }

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.DAMAGE;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Bonus Damage",
      targetType: "creature",
      activationType: "special",
      addItemConsume: true,
      data: {
        damage: damagePatch({
          parts: [DDBEnricherData.basicDamagePart({
            customFormula: this.useProfDamage ? "@prof" : "@details.level",
            types: DDBEnricherData.allDamageTypes(),
          })],
        }),
      },
    };
  }

  override get override(): IDDBOverrideData {
    const uses = this._getGeneratedUses({
      type: "race",
      name: this.data.name,
    });
    return {
      uses,
    };
  }

  override get effects(): IDDBEffectHint[] {
    const midiOptionalChanges = this.useProfDamage
      ? [{
        name: "furyOfTheSmall",
        data: {
          label: `${this.ddbParser.name} (Only use on targets larger than you)`,
          count: "turn",
          "damage.all": "(@prof)",
          countAlt: `ItemUses.${this.data.name}`,
        },
      }]
      : [{
        name: "furyOfTheSmall",
        data: {
          label: `${this.ddbParser.name} (Only use on targets larger than you)`,
          "damage.all": "(@details.level)",
          countAlt: `ItemUses.${this.data.name}`,
        },
      }];

    return [
      {
        midiOnly: true,
        options: {
          transfer: true,
        },
        name: "Fury of the Small (Automation)",
        midiOptionalChanges,
        data: {
          duration: {
            value: null,
            expiry: null,
            expired: undefined,
          },
        },
      },
    ];
  }

  // get useDefaultAdditionalActivities() {
  //   return true;
  // }

  override get itemMacro(): IDDBItemMacro {
    return {
      type: "feat",
      name: "furyOfTheSmall.js",
    };
  }

  override get setMidiOnUseMacroFlag(): IDDBSetMidiOnUseMacroFlag {
    return {
      type: "feat",
      name: "furyOfTheSmall.js",
      triggerPoints: ["preDamageRoll"],
    };
  }

}
