import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Buffering Strike and Honed Instincts each come back when you roll Initiative or finish a Short or Long Rest.
 * The Warlord Class (KibblesTasty, source 316) has an unrelated feat of the same name (Combat Help, Varied
 * Tactics), which keeps the default parse.
 */
export default class TacticalCombatant extends DDBEnricherData {

  static WARLORD_SOURCE_ID = 316;

  get isWarlordFeat(): boolean {
    const sources = (this.ddbParser?.ddbDefinition as { sources?: { sourceId: number }[] } | undefined)?.sources ?? [];
    return sources.some((source) => source.sourceId === TacticalCombatant.WARLORD_SOURCE_ID);
  }

  static benefit(name: string): IDDBAdditionalActivity {
    return {
      action: { name, type: "feat" },
      overrides: {
        noConsumeTargets: true,
        addActivityConsume: true,
        data: {
          uses: {
            spent: 0,
            max: "1",
            recovery: [
              { period: "initiative", type: "recoverAll" },
              { period: "sr", type: "recoverAll" },
            ],
          },
        },
      },
    };
  }

  // the Warlord feat's DDB actions (Combat Help, Varied Tactics) become its activities; the Drops
  // feat builds its own benefits from additionalActivities, which default activities would replace
  override get useDefaultAdditionalActivities(): boolean {
    return this.isWarlordFeat;
  }

  override get type(): IDDBActivityType | null {
    if (this.isWarlordFeat) return null;
    return DDBEnricherData.ACTIVITY_TYPES.NONE;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.isWarlordFeat) return [];
    return [
      TacticalCombatant.benefit("Buffering Strike"),
      TacticalCombatant.benefit("Honed Instincts"),
    ];
  }

}
