import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity, itemActivityId } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

export default class JavelinOfLightning extends DDBEnricherData {

  static BOLT_STRIKE = "Lightning Bolt Strike";

  override get activity(): IDDBActivityData {
    return {
      noConsumeTargets: true,
    };
  }

  override get override(): IDDBOverrideData {
    const overrideData: Record<string, any> = {
      system: {
        uses: {
          spent: null,
          max: "",
          recovery: [],
          autoDestroy: false,
        },
      },
    };
    const override: IDDBOverrideData = {
      retainUseSpent: true,
      data: overrideData,
    };

    if (this.is2014) return override;

    overrideData.system.damage = {
      base: DDBEnricherData.basicDamagePart({
        number: 1,
        denomination: 6,
        types: ["piercing", "lightning"],
      }),
    };
    return override;
  }

  /**
   * The 2014 bolt turns back into the javelin when it reaches its target, so the target takes the 4d6
   * lightning on a ranged attack rather than a save. The 2024 bolt saves the target with the rest. The
   * strike spends nothing: dnd5e can't spend another activity's use, so it is the bolt's free follow-up.
   */
  static boltStrike(): IDDBAdditionalActivity {
    return itemActivity(JavelinOfLightning.BOLT_STRIKE, DDBEnricherData.ACTIVITY_TYPES.ATTACK, {
      allowCritical: true,
      data: {
        attack: { type: { value: "ranged", classification: "weapon" } },
        damage: {
          includeBase: true,
          parts: [DDBEnricherData.basicDamagePart({ number: 4, denomination: 6, types: ["lightning"] })],
        },
        duration: instantDuration(),
      } as Partial<I5eActivity>,
    }, {
      generateAttack: true,
      generateDamage: true,
      activationOverride: {
        type: "special",
        value: null,
        condition: "Only as part of Lightning Bolt, after its use is spent: the ranged weapon attack against the bolt's target, whose hit adds 4d6 lightning damage",
      },
      // an attack with no range of its own takes the weapon's thrown ranges
      generateRange: false,
      targetOverride: { override: true, affects: { count: "1", type: "creature", choice: false }, template: {} } as IDDBActivityBuild["targetOverride"],
    });
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const bolt: IDDBAdditionalActivity = {
      init: {
        name: "Lightning Bolt",
        type: DDBEnricherData.ACTIVITY_TYPES.SAVE,
      },
      build: {
        onSave: "half",
        includeBaseDamage: false,
        generateSave: true,
        generateActivation: true,
        generateConsumption: false,
        generateDamage: true,
        generateTarget: true,
        generateRange: true,
        generateUses: true,
        saveOverride: {
          ability: ["dex"],
          dc: {
            calculation: "",
            formula: "13",
          },
        },
        damageParts: [
          DDBEnricherData.basicDamagePart({
            number: 4,
            denomination: 6,
            types: ["lightning"],
          }),
        ],
        usesOverride: {
          spent: 0,
          max: "1",
          autoDestroy: true,
          recovery: [
            {
              period: "dawn",
              type: "recoverAll",
            },
          ],
        },
      },
      overrides: {
        addActivityConsume: true,
        data: {
          img: "icons/magic/lightning/bolt-forked-large-blue-yellow.webp",
          range: {
            override: true,
            value: "",
            units: "self",
          },
          target: {
            override: true,
            affects: {
              count: "",
              type: "creature",
            },
            template: {
              contiguous: false,
              type: "line",
              size: "120",
              units: "ft",
              width: "5",
            },
          },
        },
      },
    };
    return this.is2014 ? [bolt, JavelinOfLightning.boltStrike()] : [bolt];
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override async cleanup(): Promise<void> {
    // dnd5e takes the attack mode from the last-used flag, so the strike starts thrown
    if (!this.is2014) return;
    foundry.utils.setProperty(this.data, `flags.dnd5e.last.${itemActivityId(JavelinOfLightning.BOLT_STRIKE)}.attackMode`, "thrown");
  }
}
