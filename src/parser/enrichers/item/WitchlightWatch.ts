import DDBEnricherData from "../data/DDBEnricherData";
import { itemCast, itemCastSpellName, itemFeature, setItemCastDetails, setItemCastUses, shippedItemSpellNames } from "./_ItemActivities";

/**
 * Witchlight Watch (The Wild Beyond the Witchlight): the attuned owner packs up or unpacks the
 * Witchlight Carnival as an action (an hour; not again for 8 hours), and casts fire bolt,
 * invisibility or message at will with no components, using Intelligence. After each invisibility
 * a d8 roll: on a 3 or 8 the watch can't cast it again until dawn. Its faint golden glow when open is
 * applied by Open the Watch, usable unattuned (5 feet dim; the text gives no radius). The weight
 * gain and the appetite are text.
 */
export default class WitchlightWatch extends DDBEnricherData {

  static SPELLS = ["Fire Bolt", "Invisibility", "Message"];

  override get activity(): IDDBActivityData {
    return {
      name: "Carnival Setup and Takedown",
      activationType: "action",
      activationCondition: "On the carnival's plane; it can't be stopped once begun, and the watch can't do it again for 8 hours",
      noConsumeTargets: true,
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      data: {
        duration: { value: "1", units: "hour", special: "", override: true },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const shipped = shippedItemSpellNames(this);
    return [
      ...WitchlightWatch.SPELLS.filter((spell) => !shipped.includes(spell)).map((spell) => itemCast(spell)),
      this.openWatch,
      itemFeature("Invisibility Check", {
        condition: "After casting invisibility from the watch: on a 3 or 8 it can't cast invisibility again until the next dawn",
        roll: { formula: "1d8", name: "Watch Invisibility" },
      }),
    ];
  }

  /** Opening the watch glows for whoever holds it, attuned or not. */
  get openWatch(): IDDBAdditionalActivity {
    const open = itemFeature("Open the Watch", {
      condition: "The open watch glows with a faint golden light; remove the effect when you close it",
      effects: true,
    });
    return { ...open, overrides: { ...open.overrides, data: { ...open.overrides?.data, visibility: { requireMagic: false } } } };
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Witchlight Watch: Glow",
        activityMatch: "Open the Watch",
        options: {
          transfer: false,
          durationSeconds: null,
          expiry: null,
          description: "The open watch glows with a faint golden light.",
        },
        tokenChanges: [
          helper.upgradeChange(5, 20, "token.light.dim"),
          helper.overrideChange("#ffd36b", 20, "token.light.color"),
        ],
      },
    ];
  }

  /** The casts, built or shipped, are free, componentless and use Intelligence. */
  override async cleanup(): Promise<void> {
    setItemCastUses(this.data, { unlimited: WitchlightWatch.SPELLS });
    setItemCastDetails(this.data, Object.fromEntries(WitchlightWatch.SPELLS.map((spell) => [spell, {
      ignoreProperties: ["vocal", "somatic", "material"],
    }])));
    for (const activity of Object.values(this.data.system?.activities ?? {}) as I5eActivity[]) {
      if (activity.type !== "cast" || !WitchlightWatch.SPELLS.includes(itemCastSpellName(activity))) continue;
      foundry.utils.setProperty(activity, "spell.ability", "int");
    }
  }

}
