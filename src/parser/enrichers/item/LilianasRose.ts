import DDBEnricherData from "../data/DDBEnricherData";
import {
  castFallbacks, dropCastFallbacks, itemActivity, itemCast, itemFeature, setItemCastDetails, setItemCastUses, shippedItemSpellNames,
} from "./_ItemActivities";

/**
 * Liliana's Rose (Tales from the Shadows), carried:
 * - Rose of Radiance: candle light (a transfer effect to disable when extinguished); a bonus action
 *   brightens it to a hooded lantern's.
 * - Not Yet My Love: spare the dying at will, touching the creature with the rose.
 * - Shared Suffering, once per long rest: prick your finger for 2d6 damage (bonus action), then
 *   touch a creature to heal it 2d6 or give it 2d6 temporary hit points (an action).
 * - Inspiration of the Muse, once per long rest: one creature gains inspiration until your next long
 *   rest (no effect, as an override would pin dnd5e's inspiration on and stop it being spent).
 * The parsed long-rest pool is the text's, and each property keeps its own.
 */
export default class LilianasRose extends DDBEnricherData {

  static LIGHT = "Rose of Radiance";
  static PRICK = "Shared Suffering: Prick";
  static SPELL = "Spare the Dying";

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: LilianasRose.LIGHT,
      activationType: "bonus",
      activationCondition: "Brighten the rose to a hooded lantern's light, or dim it again (remove Lantern Light) or extinguish it (also disable Candle Light)",
      overrideActivation: true,
      noConsumeTargets: true,
      targetSelf: true,
      rangeSelf: true,
      data: {
        duration: { value: "", units: "spec", special: "Until you adjust the light again", override: true },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      ...castFallbacks([{ spell: LilianasRose.SPELL, condition: "Touch the creature with the rose", targetCreature: true }])
        .map((fallback) => {
          // the linked cast's touch range
          foundry.utils.setProperty(fallback, "build.rangeOverride", { override: true, value: null, units: "touch", special: "" });
          return fallback;
        }),
      ...(shippedItemSpellNames(this).includes(LilianasRose.SPELL) ? [] : [itemCast(LilianasRose.SPELL)]),
      itemActivity(LilianasRose.PRICK, DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        addActivityConsume: true,
        noConsumeTargets: false,
        data: {
          uses: { spent: 0, max: "1", recovery: [{ period: "lr", type: "recoverAll", formula: "" }] },
          damage: { parts: [DDBEnricherData.basicDamagePart({ number: 2, denomination: 6 })] },
          duration: { value: "", units: "inst", special: "", override: true },
        },
      }, {
        activationOverride: { type: "bonus", value: 1, condition: "Prick your finger on a thorn; the rose feeds on your blood" },
      }),
      ...[
        { name: "Shared Suffering: Heal", type: "healing" },
        { name: "Shared Suffering: Temporary Hit Points", type: "temphp" },
      ].map((heal) => itemActivity(heal.name, DDBEnricherData.ACTIVITY_TYPES.HEAL, {
        data: {
          healing: DDBEnricherData.basicDamagePart({ number: 2, denomination: 6, types: [heal.type] }),
          duration: { value: "", units: "inst", special: "", override: true },
        },
      }, {
        activationOverride: {
          type: "action",
          value: 1,
          condition: heal.type === "temphp"
            ? "After the prick, touch the rose to a creature; you can't heal the rose's damage until these temporary hit points are gone"
            : "After the prick, touch the rose to a creature",
        },
        rangeOverride: { override: true, value: null, units: "touch", special: "" },
        targetOverride: { override: true, affects: { type: "creature", count: "1", choice: false }, template: {} } as IDDBActivityBuild["targetOverride"],
      })),
      itemFeature("Inspiration of the Muse", {
        activationType: "action",
        period: "lr",
        targetCreature: true,
        condition: "The creature gains inspiration, which expires if unspent when you next finish a long rest",
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Liliana's Rose: Candle Light",
        options: {
          transfer: true,
          durationSeconds: null,
          description: "The rose sheds light like a candle: bright light in a 5-foot radius and dim light for an additional 5 feet. Disable this effect while the rose is extinguished.",
        },
        tokenChanges: [
          helper.upgradeChange("5", 20, "token.light.bright"),
          helper.upgradeChange("10", 20, "token.light.dim"),
        ],
      },
      {
        name: "Liliana's Rose: Lantern Light",
        activityMatch: LilianasRose.LIGHT,
        options: {
          transfer: false,
          durationSeconds: null,
          description: "The rose shines like a hooded lantern: bright light in a 30-foot radius and dim light for an additional 30 feet. Remove this effect to dim it back to candle light.",
        },
        tokenChanges: [
          helper.upgradeChange("30", 20, "token.light.bright"),
          helper.upgradeChange("60", 20, "token.light.dim"),
        ],
      },
    ];
  }

  override async cleanup(): Promise<void> {
    setItemCastUses(this.data, { unlimited: [LilianasRose.SPELL] });
    setItemCastDetails(this.data, { [LilianasRose.SPELL]: { range: { value: "", units: "touch" } } });
    dropCastFallbacks(this, [LilianasRose.SPELL]);
  }

  override get override(): IDDBOverrideData {
    return {
      retainActivityUseSpent: true,
      uses: { spent: 0, max: "", recovery: [] },
    };
  }

}
