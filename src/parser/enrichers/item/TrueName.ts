import DDBEnricherData from "../data/DDBEnricherData";
import _Illrigger from "../class/illrigger/_Illrigger";
import { itemActivity, itemFeature } from "./_ItemActivities";

/**
 * True Name (The Illrigger Revised), every weapon record, attuned by an illrigger: on an 18-20
 * attack roll that places a seal, you can place an additional one (a description utility). The +1,
 * +2 and +3 records (DDB's magical bonus) raise seal damage by 1d6, 2d6 or 3d6: a damage rule bonus
 * on Baleful Interdict's Burn Seal rolls and Unleash Hell (which deals the burned seals' damage),
 * the type following the roll's. Once per dusk, reducing an enemy to 0 hit points regains a seal
 * (+2), or two seals and temporary hit points equal to your illrigger level (+3), given back to
 * the Baleful Interdict pool (Foundry clamps the spent count at 0). A DMG firearm record loads its
 * base firearm's enricher with all of this added (`withFirearm`), keeping its magazine and Reload.
 */
export default class TrueName extends DDBEnricherData {

  static RECLAIM = "Reclaim a Seal";
  static RECLAIM_TWO = "Reclaim Two Seals";

  /**
   * The Baleful Interdict seal pool by type and identifier, which dnd5e resolves on any illrigger,
   * including for a copy dragged from a compendium (a bare name resolves only on a character import).
   */
  static sealRecovery(value: number): I5eConsumptionTarget {
    return { ..._Illrigger.sealConsumeTarget(value), target: "feat:baleful-interdict" };
  }

  /** The activities Baleful Interdict and Unleash Hell roll seal damage with. */
  static SEAL_ACTIVITIES = ["Burn Seal (Fire)", "Burn Seal (Necrotic)", "Unleash Hell"];

  /** A weapon record, not the unmunched family root that DDB's bare "True Name" names. */
  static isWeapon(enricher: DDBEnricherData): boolean {
    return (enricher.ddbParser?.originalName ?? enricher.name).startsWith("True Name ");
  }

  /** The tier from the record name's +N; DDB's "True Name Greatclub +3" drops the comma. */
  static tier(enricher: DDBEnricherData): number {
    const match = (/,? \+(\d)$/).exec(enricher.ddbParser?.originalName ?? enricher.name);
    return match ? Number(match[1]) : 0;
  }

  static trueNameActivities(enricher: DDBEnricherData): IDDBAdditionalActivity[] {
    if (!TrueName.isWeapon(enricher)) return [];
    const tier = TrueName.tier(enricher);
    const result = [
      itemFeature("Additional Seal", {
        condition: "When you roll an 18, 19, or 20 on an attack roll with this weapon and place a seal on a creature as part of the attack, you can place an additional seal on it",
      }),
    ];
    if (tier === 2) {
      const reclaim = itemFeature(TrueName.RECLAIM, {
        period: "dusk",
        condition: "When you reduce an enemy to 0 hit points (no action required) with a seal spent: regain a seal",
      });
      reclaim.overrides = {
        ...reclaim.overrides,
        additionalConsumptionTargets: [TrueName.sealRecovery(-1)],
        data: { ...(reclaim.overrides?.data ?? {}), ..._Illrigger.boonVisibility(1) },
      };
      result.push(reclaim);
    } else if (tier === 3) {
      result.push(itemActivity(TrueName.RECLAIM_TWO, DDBEnricherData.ACTIVITY_TYPES.HEAL, {
        addActivityConsume: true,
        noConsumeTargets: false,
        additionalConsumptionTargets: [TrueName.sealRecovery(-2)],
        data: {
          uses: { spent: 0, max: "1", recovery: [{ period: "dusk", type: "recoverAll", formula: "" }] },
          healing: DDBEnricherData.basicDamagePart({ customFormula: _Illrigger.ILLRIGGER_LEVEL, types: ["temphp"] }),
          duration: { value: "", units: "inst", special: "", override: true },
          // only an illrigger has the seal pool to give back to
          ..._Illrigger.boonVisibility(1),
        },
      }, {
        activationOverride: {
          type: "special",
          value: null,
          condition: "When you reduce an enemy to 0 hit points (no action required): regain two seals and gain these temporary hit points",
        },
      }));
    }
    return result;
  }

  static trueNameEffects(enricher: DDBEnricherData): IDDBEffectHint[] {
    const tier = TrueName.tier(enricher);
    if (tier === 0 || !TrueName.isWeapon(enricher)) return [];
    return [
      {
        name: "True Name: Seal Damage",
        changes: [
          DDBEnricherData.ChangeHelper.ruleBonusChange("damage", `${tier}d6`, {
            conditions: {
              o: "OR",
              v: TrueName.SEAL_ACTIVITIES.map((name) => ({ k: "activity.name", o: "exact", v: name })),
            },
          }),
        ],
        options: {
          transfer: true,
          durationSeconds: null,
          // dnd5e sums every matching rule bonus, so a second equipped True Name would add its dice too
          description: `The damage dealt by your seals increases by ${tier}d6. This doesn't combine with another True Name weapon's increase: disable the lower one.`,
        },
      },
    ];
  }

  /** The override flags the reclaims need: a kept spent use, and the seal pool linked on import. */
  static trueNameOverride(enricher: DDBEnricherData): IDDBOverrideData | null {
    return TrueName.isWeapon(enricher) && TrueName.tier(enricher) >= 2
      ? { retainActivityUseSpent: true, replaceActivityUses: true }
      : null;
  }

  /** The base firearm's enricher with True Name's activities, seal damage and reclaim flags added. */
  static withFirearm(Firearm: EnricherConstructor): EnricherConstructor {
    // a mixin base must be a plain constructor type; the firearm classes are concrete
    const Base = Firearm as new (...args: ConstructorParameters<EnricherConstructor>) => DDBEnricherData;
    return class TrueNameFirearm extends Base {

      override get additionalActivities(): IDDBAdditionalActivity[] {
        // Reload and Burst Fire are the mundane firearm's, so they stay usable unattuned like its attack
        const firearm = (super.additionalActivities ?? []).map((activity) =>
          foundry.utils.mergeObject(activity, { overrides: { data: { visibility: { requireMagic: false } } } }, { inplace: false }),
        );
        return [...firearm, ...TrueName.trueNameActivities(this)];
      }

      override get effects(): IDDBEffectHint[] {
        return [...super.effects, ...TrueName.trueNameEffects(this)];
      }

      override get override(): IDDBOverrideData | null {
        const base = super.override;
        const trueName = TrueName.trueNameOverride(this);
        return base || trueName ? { ...(base ?? {}), ...(trueName ?? {}) } : null;
      }

    };
  }

  get tier(): number {
    return TrueName.tier(this);
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return TrueName.trueNameActivities(this);
  }

  override get effects(): IDDBEffectHint[] {
    return TrueName.trueNameEffects(this);
  }

  override get override(): IDDBOverrideData | null {
    return TrueName.trueNameOverride(this);
  }

}
