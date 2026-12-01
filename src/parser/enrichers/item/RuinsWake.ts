import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity, itemProperty, unrestrictedDamageParts } from "./_ItemActivities";

/**
 * Ruin's Wake, a staged artifact (Dormant, Awakened, Exalted; the unsuffixed record carries the
 * exalted text). Dormant: a reaction when hit by a melee attack makes a melee attack with Advantage
 * against the attacker, once per short or long rest (Retaliate). Awakened: the parser's lightning
 * line (DC 15, 8d6) once per dawn. Exalted: a battle cry (a bonus action, once per dawn) giving each
 * creature of your choice within 30 feet Advantage on attack rolls until the start of your next
 * turn, an area on the wielder that targets chosen allies and applies a native advantage rule; and
 * once per dawn, regaining hit points equal to the damage of an attack that drops a creature to 0
 * (Bloodthirst). Each property has its own use: DDB's single item use was shared between the
 * reaction (short rest) and the lightning (dawn).
 */
export default class RuinsWake extends DDBEnricherData {

  static BATTLE_CRY = "Battle Cry";

  /** 0 dormant, 1 awakened, 2 exalted; the unsuffixed record reads as exalted. */
  get stage(): number {
    const match = (/\((Dormant|Awakened|Exalted)\)\s*$/i).exec(this.ddbParser?.originalName ?? this.name);
    return match ? ["dormant", "awakened", "exalted"].indexOf(match[1].toLowerCase()) : 2;
  }

  override get keepParsedActivities(): boolean {
    return true;
  }

  // the ordinary attack owns DDB's extra piercing die: with Retaliate rolling the same dice the
  // parser would treat them as claimed and leave the attack without them
  override get activity(): IDDBActivityData {
    return {
      primaryOnly: true,
      data: { damage: { includeBase: true, parts: this.extraParts } },
    };
  }

  /**
   * DDB's extra piercing dice; the unsuffixed record carries no damage modifier (nor a magical
   * bonus), so it takes the exalted stage's 2d8.
   */
  get extraParts(): I5eDamagePart[] {
    const parts = unrestrictedDamageParts(this);
    if (parts.length > 0 || (/\((Dormant|Awakened|Exalted)\)\s*$/i).test(this.ddbParser?.originalName ?? this.name)) return parts;
    return [DDBEnricherData.basicDamagePart({ number: 2, denomination: 8, type: "piercing" })];
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemActivity("Retaliate", DDBEnricherData.ACTIVITY_TYPES.ATTACK, {
        addActivityConsume: true,
        data: {
          attack: { ability: "", bonus: "", flat: false, type: { value: "melee", classification: "weapon" } },
          // the spear's own attack: its damage and DDB's extra piercing die
          damage: { includeBase: true, parts: this.extraParts },
          uses: { spent: 0, max: "1", recovery: [{ period: "sr", type: "recoverAll", formula: "" }] },
          duration: { value: "", units: "inst", special: "", override: true },
        },
      }, {
        activationOverride: { type: "reaction", value: 1, condition: "You are hit by a melee attack: attack the attacker with Advantage" },
        rangeOverride: { override: true, value: "5", units: "ft", special: "" },
        targetOverride: { override: true, affects: { count: "1", type: "creature", choice: false }, template: {} } as IDDBActivityBuild["targetOverride"],
      }),
      ...(this.stage >= 2
        ? [
          itemProperty(RuinsWake.BATTLE_CRY, DDBEnricherData.ACTIVITY_TYPES.UTILITY, {
            activationType: "bonus",
            condition: "While holding the spear: each creature you choose within 30 feet",
            template: { type: "radius", size: "30" },
            range: { value: null, units: "self" },
            uses: { max: "1", period: "dawn" },
            data: { target: { affects: { type: "ally", choice: true } } },
          }),
          itemActivity("Bloodthirst", DDBEnricherData.ACTIVITY_TYPES.HEAL, {
            addActivityConsume: true,
            data: {
              // the damage dealt is only known at the table, so it is entered as the roll's bonus
              healing: DDBEnricherData.basicDamagePart({ customFormula: "0", type: "healing" }),
              uses: { spent: 0, max: "1", recovery: [{ period: "dawn", type: "recoverAll", formula: "" }] },
              duration: { value: "", units: "inst", special: "", override: true },
            },
          }, {
            activationOverride: { type: "special", value: null, condition: "You reduce a creature to 0 hit points with an attack from the spear: add the damage you dealt as a situational bonus" },
          }),
        ]
        : []),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const retaliate: IDDBEffectHint = {
      name: "Ruin's Wake: Retaliate",
      ac5eOnly: true,
      options: {
        transfer: true,
        durationSeconds: null,
        expiry: null,
        description: "Retaliate attacks with Advantage.",
      },
      ac5eChanges: [
        DDBEnricherData.ChangeHelper.ac5eChange(
          `${DDBEnricherData.ChangeHelper.ac5eSelfItemCondition()} && activity.name === 'Retaliate'`,
          20,
          "flags.automated-conditions-5e.attack.advantage",
        ),
      ],
    };
    if (this.stage < 2) return [retaliate];
    return [
      retaliate,
      {
        name: "Battle Cry",
        activityMatch: RuinsWake.BATTLE_CRY,
        changes: [DDBEnricherData.ChangeHelper.ruleAdvantageChange("attack")],
        options: {
          transfer: false,
          expiry: "sourceStart",
          description: "Advantage on attack rolls until the start of the battle crier's next turn.",
        },
      },
    ];
  }

  override get override(): IDDBOverrideData {
    return {
      retainActivityUseSpent: true,
      uses: { spent: 0, max: "", recovery: [] },
      func: ({ enricher }) => {
        // the unsuffixed record carries no magical bonus modifier; it reads as exalted
        if (!foundry.utils.getProperty(enricher.data, "system.magicalBonus") && this.stage === 2) {
          foundry.utils.setProperty(enricher.data, "system.magicalBonus", 3);
        }
        const activities = (enricher.data.system as { activities?: Record<string, I5eActivity> }).activities ?? {};
        for (const activity of Object.values(activities)) {
          if (activity.type !== "save") continue;
          // the lightning line: once per dawn from its own use, with fresh objects as parsed
          // activities can share them
          activity.uses = { spent: 0, max: "1", recovery: [{ period: "dawn", type: "recoverAll", formula: "" }] } as I5eActivity["uses"];
          activity.consumption = {
            ...activity.consumption,
            targets: [{ type: "activityUses", target: "", value: "1", scaling: { mode: "", formula: "" } }],
          } as I5eActivity["consumption"];
        }
      },
    };
  }

}
