import DDBEnricherData from "../data/DDBEnricherData";
import { artifactStage, fillUnstagedMagicalBonus, itemActivity, itemFeature, itemProperty } from "./_ItemActivities";

/**
 * Agony, a Vestige of Divergence (Tal'Dorei Campaign Setting Reborn; Dormant, Awakened, Exalted,
 * the unsuffixed record carrying the exalted text). A creature it damages is marked for 10 minutes
 * or until another is damaged, and hits against the marked creature deal an extra 1d6, 1d8 or 2d8
 * piercing (DDB's restricted attack, renamed). Awakened: the marked creature has Disadvantage on
 * Constitution checks and saves (concentration included), and reducing a creature to 0 hit points
 * allows a melee attack as a bonus action. Exalted: a critical hit forces a DC 17 Wisdom save or
 * Frightened for 1 minute. The parse gave every activity the mark's 10 minutes; the unsuffixed
 * record gets the exalted +3 and the marked attack DDB left off.
 */
export default class Agony extends DDBEnricherData {

  static MARK = "Mark Creature";

  static FRIGHTEN = "Dreadful Critical";

  static MARKED = "Against a Marked Creature";

  get stage(): number {
    return artifactStage(this.ddbParser?.originalName ?? this.name);
  }

  get isUnstaged(): boolean {
    return !(/\((Dormant|Awakened|Exalted)\)\s*$/i).test(this.ddbParser?.originalName ?? this.name);
  }

  override get clearAutoStatusEffect(): boolean {
    return true;
  }

  override get activity(): IDDBActivityData {
    return { primaryOnly: true, data: { duration: { value: "", units: "inst", special: "", override: true } } };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const inst = { value: "", units: "inst", special: "", override: true } as I5eActivity["duration"];
    return [
      itemFeature(Agony.MARK, {
        condition: "You damage a creature with Agony: it is marked for 10 minutes or until you damage a different creature",
        range: { value: "5", units: "ft" },
        targetCreature: true,
        duration: { value: "10", units: "minute" },
        effects: true,
      }),
      // DDB's unsuffixed record has no restricted attack for the marked creature
      ...(this.isUnstaged
        ? [itemActivity(Agony.MARKED, DDBEnricherData.ACTIVITY_TYPES.ATTACK, {
          data: {
            visibility: { requireMagic: true } as I5eActivity["visibility"],
            attack: { ability: "", bonus: "", flat: false, type: { value: "melee", classification: "weapon" } },
            damage: { includeBase: true, parts: [DDBEnricherData.basicDamagePart({ number: 2, denomination: 8, type: "piercing" })] },
            duration: inst,
          },
        }, {
          activationOverride: { type: "action", value: 1, condition: "" },
          rangeOverride: { override: true, value: "5", units: "ft", special: "" },
          targetOverride: { override: true, affects: { count: "1", type: "creature", choice: false }, template: {} } as IDDBActivityBuild["targetOverride"],
        })]
        : []),
      ...(this.stage >= 1
        ? [itemActivity("Follow-Up Attack", DDBEnricherData.ACTIVITY_TYPES.ATTACK, {
          data: {
            // a property of the attuned flail; attacks are otherwise left usable unattuned
            visibility: { requireMagic: true } as I5eActivity["visibility"],
            attack: { ability: "", bonus: "", flat: false, type: { value: "melee", classification: "weapon" } },
            damage: { includeBase: true, parts: [] },
            duration: inst,
          },
        }, {
          activationOverride: { type: "bonus", value: 1, condition: "Immediately after you reduce a creature to 0 hit points with an attack using Agony" },
          rangeOverride: { override: true, value: "5", units: "ft", special: "" },
          targetOverride: { override: true, affects: { count: "1", type: "creature", choice: false }, template: {} } as IDDBActivityBuild["targetOverride"],
        })]
        : []),
      ...(this.stage >= 2
        ? [itemProperty(Agony.FRIGHTEN, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
          save: { ability: ["wis"], formula: "17" },
          condition: "You score a critical hit with Agony; on a success the target is immune to this for 24 hours",
          range: { value: "5", units: "ft" },
          data: { duration: inst },
        })]
        : []),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Agony: Marked",
        activityMatch: Agony.MARK,
        changes: this.stage >= 1
          ? [
            helper.disadvantageAbilityCheckChange("con"),
            helper.disadvantageAbilitySaveChange("con"),
            // concentration saves roll through their own mode
            helper.concentrationRollModeChange(-1),
          ]
          : [],
        options: {
          transfer: false,
          durationSeconds: 600,
          description: `Marked by Agony: its hits deal an extra ${["1d6", "1d8", "2d8"][this.stage]} piercing damage to you${this.stage >= 1 ? ", and you have Disadvantage on Constitution checks and saving throws" : ""}. Ends after 10 minutes or when the wielder damages a different creature.`,
        },
      },
      ...(this.stage >= 2
        ? [{
          name: "Agony: Frightened",
          activityMatch: Agony.FRIGHTEN,
          statuses: ["Frightened"],
          options: { transfer: false, durationSeconds: 60 },
        }]
        : []),
    ];
  }

  override get override(): IDDBOverrideData {
    return {
      func: ({ enricher }) => {
        fillUnstagedMagicalBonus(enricher, 3);
        const activities = (enricher.data.system as { activities?: Record<string, I5eActivity> }).activities ?? {};
        for (const [id, activity] of Object.entries(activities)) {
          // the parser's save is rebuilt above, as additional activities on a weapon replace it
          if (activity.type === "save" && activity.name === "Save") {
            delete activities[id];
            continue;
          }
          if (!activity.name?.startsWith("Restriction: When you hit a creature marked")) continue;
          // DDB's own marked attack makes the one built for an unsuffixed record redundant
          for (const [builtId, built] of Object.entries(activities)) {
            if (builtId !== id && built.name === Agony.MARKED) delete activities[builtId];
          }
          activity.name = Agony.MARKED;
          foundry.utils.setProperty(activity, "duration", { value: "", units: "inst", special: "", override: true });
          foundry.utils.setProperty(activity, "visibility.requireMagic", true);
        }
      },
    };
  }

}
