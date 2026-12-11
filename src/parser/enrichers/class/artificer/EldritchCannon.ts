import DDBEnricherData from "../../data/DDBEnricherData";
import { usesPatch } from "../../data/ActivityShapes";

export default class EldritchCannon extends DDBEnricherData {
  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.SUMMON;
  }

  override get generateSummons(): boolean {
    return true;
  }

  override get summonsFunction(): ((data: ICompanionData) => Promise<ICompanionResult>) | null {
    return this.is2014
      ? DDBImporter.lib.DDBSummonsInterface.getEldritchCannons2014
      : DDBImporter.lib.DDBSummonsInterface.getEldritchCannons2024;
  }

  override get activity(): IDDBActivityData {
    return {
      id: "summonEldriComp1",
      targetType: "creature",
      noTemplate: true,
      profileKeys: this.is2014
        ? [
          { count: 1, name: "EldritchCannonFlamethrower2014" },
          { count: 1, name: "EldritchCannonForceBallista2014" },
          { count: 1, name: "EldritchCannonProtector2014" },
        ]
        : [
          { count: 1, name: "EldritchCannon2024" },
        ],
      summons: {
        match: {
          proficiency: false,
          attacks: true,
          saves: true,
        },
        bonuses: {
          ac: "",
          hp: `@classes.${this.classIdentifier("Artificer")}.levels*5`,
          attackDamage: `@scale.${this.subclassIdentifier("Artillerist")}.eldritch-cannon`,
          saveDamage: `@scale.${this.subclassIdentifier("Artillerist")}.eldritch-cannon`,
          healing: this.is2014 ? "@abilities.int.mod" : `@scale.${this.subclassIdentifier("Artillerist")}.healing-dice + @abilities.int.mod`,
        },
      },
      data: {
        _id: "summonEldriComp1",
        creatureSizes: ["sm", "tiny"],
      },
    };
  }


  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        action: {
          name: "Eldritch Cannon: Flamethrower",
          type: "class",
        },
      },
      {
        action: {
          name: "Eldritch Cannon: Force Ballista",
          type: "class",
        },
      },
      {
        action: {
          name: "Eldritch Cannon: Protector",
          type: "class",
        },
      },
      {
        init: {
          name: "Summon With Spell Slot",
          type: DDBEnricherData.ACTIVITY_TYPES.FORWARD,
        },
        build: {
        },
        overrides: {
          activationType: "action",
          data: {
            activity: {
              id: "summonEldriComp1",
            },
            consumption: {
              targets: [
                {
                  type: "spellSlots",
                  value: "1",
                  target: "1",
                  scaling: { mode: "level", formula: "" },
                },
              ],
              scaling: {
                allowed: true,
                max: "",
              },
              spellSlot: true,
            },
            uses: usesPatch({ spent: null, max: "" }),
            midiProperties: {
              confirmTargets: "default",
            },
          },
        },
      },
    ];
  }

  override get override(): IDDBOverrideData {
    const uses = this.is2014
      ? this._getUsesWithSpent({
        type: "class",
        name: "Create Eldritch Cannon",
      })
      : this._getUsesWithSpent({
        type: "class",
        name: "Create Eldritch Cannon",
      });
    return {
      uses,
    };
  }
}
