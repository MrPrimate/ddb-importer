import _Warlord from "./_Warlord";

/**
 * Packleader's Presence level 15. While under Pass without Trace, one Leadership Die takes the Hide
 * action at the end of the warlord's turn without an action. The Battlefield Presence copy of the
 * feature (one die for Advantage on the granted ally's first attack) is shaped by the Battlefield
 * Presence enricher; under Pass without Trace it costs nothing, a second activity here.
 */
export default class GhostsOfTheWild extends _Warlord {

  // the feature builds no activity of its own: its DDB actions (this one and its siblings) do
  override get useDefaultAdditionalActivities(): boolean {
    return true;
  }

  override get addToDefaultAdditionalActivities(): boolean {
    return true;
  }

  override get type(): IDDBActivityType | null {
    return this.isAction ? _Warlord.ACTIVITY_TYPES.UTILITY : _Warlord.ACTIVITY_TYPES.NONE;
  }

  override get activity(): IDDBActivityData | null {
    if (!this.isAction) return null;
    return {
      activationType: "special",
      activationCondition: "At the end of your turn, while under Pass without Trace",
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      ..._Warlord.spendDice(),
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.isAction) return [];
    return [
      {
        init: { name: "Battlefield Presence (Pass without Trace)", type: _Warlord.ACTIVITY_TYPES.UTILITY, id: "utilGhoWilBPPwT1" },
        build: { generateConsumption: false },
        overrides: {
          activationType: "special",
          activationCondition: "You grant an attack with Battlefield Presence while the ally is under Pass without Trace",
          targetType: "ally",
          targetCount: 1,
          noTemplate: true,
          noConsumeTargets: true,
        },
      },
    ];
  }

  override get effects(): IDDBEffectHint[] {
    if (this.isAction) return [];
    return [
      {
        name: "Ghosts of the Wild (Pass without Trace)",
        activityMatch: "Battlefield Presence (Pass without Trace)",
        options: {
          transfer: false,
          expiry: "sourceStart",
          description: "Advantage on the first attack roll made before the start of the warlord's next turn. Without DAE or AC5e the effect lasts for every attack until then.",
        },
        changes: [_Warlord.ChangeHelper.ruleAdvantageChange("attack")],
        ac5eChanges: [_Warlord.ChangeHelper.ac5eChange("once; 1", 20, "flags.automated-conditions-5e.attack.advantage")],
        // DAE and AC5e each end the effect after the one attack; the native expiry is the ceiling
        daeSpecialDurations: ["1Attack"],
      },
    ];
  }
}
