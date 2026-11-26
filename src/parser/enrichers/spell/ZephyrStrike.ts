import DDBEnricherData from "../data/DDBEnricherData";

/**
 * The bonus-action cast puts the caster in the wind for the minute (no opportunity attacks from
 * their movement). Once, they can give one weapon attack advantage, which the roll dialog sets; the
 * Wind Strike activity is that attack's extra 1d8 force against the target, and Zephyr Speed, a
 * separate self activity so the effect lands on the caster, is the 30 feet of walking speed until
 * the end of the turn, hit or miss. Midi keeps its optional damage bonus on the cast's effect and
 * its macro adds the speed, so the speed effect is not built for it.
 */
export default class ZephyrStrike extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      targetType: "self",
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: { name: "Wind Strike", type: DDBEnricherData.ACTIVITY_TYPES.DAMAGE },
        build: {
          generateDamage: true,
          generateConsumption: false,
          noSpellslot: true,
          generateDuration: true,
          durationOverride: { units: "inst", concentration: false },
          damageParts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 8, type: "force", scalingMode: "none" })],
          activationOverride: { type: "special", condition: "Once: the weapon attack you gave advantage hits" },
        },
        overrides: {
          noTemplate: true,
          noeffect: true,
          data: { damage: { critical: { allow: true } } },
        },
      },
      {
        init: { name: "Zephyr Speed", type: DDBEnricherData.ACTIVITY_TYPES.UTILITY },
        build: {
          generateConsumption: false,
          noSpellslot: true,
          generateDuration: true,
          durationOverride: { units: "inst", concentration: false },
          generateTarget: true,
          activationOverride: { type: "special", condition: "Once: after the weapon attack you gave advantage, hit or miss" },
        },
        overrides: {
          targetType: "self",
          noTemplate: true,
        },
      },
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Zephyr Strike",
        activityMatch: "Cast",
        options: {
          durationSeconds: 60,
          description: "Your movement doesn't provoke opportunity attacks. Once before the spell ends, you can give yourself advantage on one weapon attack roll on your turn; that attack deals an extra 1d8 force damage on a hit (Wind Strike), and your walking speed increases by 30 feet until the end of that turn (Zephyr Speed).",
        },
      },
      {
        noCreate: true,
        midiOnly: true,
        optionalMacroChanges: [
          {
            optionPostfix: "ZephyrStrike.macroToCall",
            macroType: "spell",
            macroName: "zephyrStrike.js",
            document: this.data,
          },
        ],
        midiOptionalChanges: [
          {
            name: "ZephyrStrike",
            data: {
              count: "1",
              label: "Gain Zephyr Strike damage bonus?",
              "damage.mwak": "1d8",
              "damage.rwak": "1d8",
              criticalDamage: "1",
            },
          },
        ],
        data: {
          flags: {
            dae: {
              selfTarget: true,
              selfTargetAlways: true,
            },
          },
        },
      },
      {
        name: "Zephyr Strike: Speed",
        activityMatch: "Zephyr Speed",
        midiNever: true,
        changes: [
          DDBEnricherData.ChangeHelper.addChange("30", 20, "system.attributes.movement.speeds.walk"),
        ],
        options: {
          // "until the end of that turn": the effect rides the caster, applied on their own turn
          expiry: "turnEnd",
          durationSeconds: null,
        },
      },
    ];
  }

  override get itemMacro(): IDDBItemMacro {
    return {
      name: "zephyrStrike.js",
      type: "spell",
    };
  }
}
