import _Warlord from "./_Warlord";

/**
 * Warlord level 1. In place of one of the warlord's attacks in the Attack action, an ally that
 * can see or hear the warlord gets one extra attack the next time it takes the Attack action
 * (once per round, lost at the start of the warlord's next turn).
 *
 * Also shapes DDB's copies of the action on the Presence features that change it, routed here by
 * NAME_HINT_INCLUDES: Ghosts of the Wild (Packleader 15) spends one Leadership Die for Advantage
 * on that ally's first attack, free while under Pass without Trace.
 */
export default class BattlefieldPresence extends _Warlord {

  override get type(): IDDBActivityType | null {
    return _Warlord.ACTIVITY_TYPES.UTILITY;
  }

  get isGhostsOfTheWild(): boolean {
    return this.variant === "Ghosts of the Wild";
  }

  override get activity(): IDDBActivityData {
    return {
      activationType: "special",
      activationCondition: "In place of an attack when you take the Attack action",
      targetType: "ally",
      targetCount: 1,
      noTemplate: true,
      ...(this.isGhostsOfTheWild ? _Warlord.spendDice() : { noConsumeTargets: true }),
    };
  }

  override get effects(): IDDBEffectHint[] {
    if (!this.isGhostsOfTheWild) return [];
    return [
      {
        name: "Ghosts of the Wild",
        activityMatch: this.data.name,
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
