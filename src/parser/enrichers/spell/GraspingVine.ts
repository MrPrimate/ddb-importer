import DDBEnricherData from "../data/DDBEnricherData";

export default class GraspingVine extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.SUMMON;
  }

  override get summonsFunction(): ((data: ICompanionData) => Promise<ICompanionResult>) | null {
    return DDBImporter.lib.DDBSummonsInterface.getGraspingVines2024;
  }

  override get generateSummons(): boolean {
    return true;
  }

  /**
   * DDB's Grappled from the 2024 text would sit on the summon activity, and dnd5e applies a summon
   * activity's effects to the creatures it summons, grappling the vine itself. The vine's own attack
   * is built from the same text and grapples its target.
   */
  override get clearAutoEffects(): boolean {
    return true;
  }

  override get activity(): IDDBActivityData {
    return {
      type: DDBEnricherData.ACTIVITY_TYPES.SUMMON,
      noTemplate: true,
      profileKeys: [
        { count: 1, name: this.is2014 ? "GraspingVine2014" : "GraspingVine" },
      ],
      summons: {
        "match": {
          "proficiency": true,
          "attacks": true,
          "saves": true,
        },
        "bonuses": {
          "ac": "",
          "hp": "",
          "attackDamage": "(@item.level)d8",
          "saveDamage": "",
          "healing": "",
        },
      },
    };
  }

  override get override(): IDDBOverrideData {
    return {
      data: {
        flags: {
          ddbimporter: {
            disposition: {
              match: true,
            },
          },
        },
      },
    };
  }
}
