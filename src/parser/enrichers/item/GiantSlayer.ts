import DDBEnricherData from "../data/DDBEnricherData";
import utils from "../../../lib/Utils";
import { noExtraAttackDamage, unrestrictedDamageParts, weaponRange } from "./_ItemActivities";
import { actionActivation } from "../data/ActivityShapes";

/**
 * Giant Slayer: a hit against a Giant deals an extra 2d6 of the weapon's type. A rule condition
 * cannot see the target, so the record DDB leaves unrestricted gets an "Against Giants" attack
 * beside the plain one, the same shape as the "Restriction:" attack its weapon variants get from
 * DDB's "Against Giants" modifier. The prone save the parser builds as an action is retimed to
 * the hit on a Giant, on the plain record and on every weapon variant. A DMG firearm record loads
 * its base firearm's enricher with these added (`withFirearm`), keeping its magazine and Reload
 * activities. Both DDB's "Restriction:" attack, which also rolls the weapon's damage, and an
 * "Against Giants" attack replace the plain shot, so each spends one.
 */
export default class GiantSlayer extends DDBEnricherData {

  static AGAINST_GIANTS = "Against Giants";

  static AGAINST_GIANTS_ID = utils.namedIDStub("Against Giants", { prefix: "ddbItem" });

  // the parser's save rider (Whelm's Shock Wave, Giant Slayer's prone save) stays beside the
  // attack built here
  override get keepParsedActivities(): boolean {
    return true;
  }

  override get activity(): IDDBActivityData | null {
    return unrestrictedDamageParts(this).length > 0 ? noExtraAttackDamage() : null;
  }

  /**
   * Retimes the parser's prone save to the hit on a Giant, within the weapon's reach. `keep` holds
   * the ids of saves another enricher built (a firearm's Burst Fire), which are left alone.
   */
  static retimeSaves(data: IEnricherItems, reach: ReturnType<typeof weaponRange>, keep = new Set<string>()): void {
    const activities = (data.system as { activities?: Record<string, I5eActivity> }).activities ?? {};
    for (const [id, activity] of Object.entries(activities)) {
      if (activity.type !== "save" || keep.has(activity._id ?? id)) continue;
      // fresh objects: the parser's activities share activation, range and target objects
      activity.activation = { type: "special", value: null, condition: "When you hit a Giant with this weapon" } as I5eActivity["activation"];
      activity.range = { override: true, value: reach.value, units: reach.units, special: "" } as I5eActivity["range"];
      activity.target = {
        override: true,
        template: { count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "ft" },
        affects: { count: "1", type: "creature", choice: false, special: "The Giant you hit" },
        prompt: false,
      } as I5eActivity["target"];
    }
  }

  /** The "Against Giants" attack replaces the plain shot, so on a firearm it spends one from the magazine. */
  static spendShot(data: IEnricherItems): void {
    const system = data.system as { uses?: { max?: string | null }; activities?: Record<string, I5eActivity> };
    const attack = system.activities?.[GiantSlayer.AGAINST_GIANTS_ID];
    if (!system.uses?.max || !attack) return;
    attack.consumption = {
      ...attack.consumption,
      targets: [{ type: "itemUses", target: "", value: "1", scaling: { mode: "", formula: "" } }],
    } as I5eActivity["consumption"];
  }

  /** The base firearm's enricher with the family's Giant attack and retimed prone save. */
  static withFirearm(Firearm: EnricherConstructor): EnricherConstructor {
    // a mixin base must be a plain constructor type; the firearm classes are concrete
    const Base = Firearm as new (...args: ConstructorParameters<EnricherConstructor>) => DDBEnricherData;
    return class GiantSlayerFirearm extends Base {

      override get keepParsedActivities(): boolean {
        return true;
      }

      override get activity(): IDDBActivityData | null {
        const base = super.activity;
        return unrestrictedDamageParts(this).length > 0 ? { ...(base ?? {}), ...noExtraAttackDamage() } : base;
      }

      override get override(): IDDBOverrideData | null {
        const base = super.override ?? {};
        const reach = weaponRange(this);
        // the item's uses are a magazine only when the firearm enricher took them over
        const magazine = (this as { supported?: boolean }).supported === true;
        const firearmActivities = new Set((super.additionalActivities ?? [])
          .map((activity) => activity.init?.id)
          .filter((id): id is string => Boolean(id)));
        return {
          ...base,
          func: (args) => {
            base.func?.(args);
            GiantSlayer.retimeSaves(args.enricher.data, reach, firearmActivities);
            if (magazine) GiantSlayer.spendShot(args.enricher.data);
          },
        };
      }

      override get additionalActivities(): IDDBAdditionalActivity[] {
        return [...(super.additionalActivities ?? []), ...GiantSlayer.againstGiants(this)];
      }

    };
  }

  override get override(): IDDBOverrideData {
    const reach = weaponRange(this);
    return {
      func: ({ enricher }) => GiantSlayer.retimeSaves(enricher.data, reach),
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return GiantSlayer.againstGiants(this);
  }

  /** The "Against Giants" attack for a record whose extra damage DDB leaves unrestricted. */
  static againstGiants(enricher: DDBEnricherData): IDDBAdditionalActivity[] {
    const parts = unrestrictedDamageParts(enricher);
    if (parts.length === 0) return [];
    return [
      {
        init: {
          name: GiantSlayer.AGAINST_GIANTS,
          type: DDBEnricherData.ACTIVITY_TYPES.ATTACK,
          id: GiantSlayer.AGAINST_GIANTS_ID,
        },
        build: {
          generateAttack: true,
          generateDamage: true,
          generateActivation: true,
          generateConsumption: false,
          includeBaseDamage: true,
          damageParts: parts,
          activationOverride: actionActivation("Attacking a Giant"),
          noeffect: true,
        },
        overrides: {
          noConsumeTargets: true,
          noeffect: true,
          data: { damage: { includeBase: true, parts } },
        },
      },
    ];
  }

}
