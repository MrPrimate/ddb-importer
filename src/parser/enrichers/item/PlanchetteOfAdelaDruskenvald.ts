import DDBEnricherData from "../data/DDBEnricherData";
import CrookedMoonRelic from "./_CrookedMoonRelic";
import { itemFeature, itemUses, removeItemCasts } from "./_ItemActivities";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Planchette of Adela Druskenvald (The Crooked Moon Part One), a relic necklace whose Intelligence
 * and Wisdom check bonus and Radiant Resistance DDB's records carry. DDB gives every rarity 5
 * charges regaining 1d4 + 1; the Very Rare has 9 (1d8 + 1) and the Legendary 13 (1d12 + 1). DDB's
 * casts spend the right charges.
 *
 * - Starlight Ward (all): taking Radiant damage lights the star-sigils for a minute, 10 feet bright
 *   and 10 more dim.
 * - Spirit Ward (Very Rare+): 3 charges to succeed on a failed save against Magic Jar or
 *   possession.
 */
export default class PlanchetteOfAdelaDruskenvald extends CrookedMoonRelic {

  static WARD = "Starlight Ward";

  get relicKey(): string {
    return "ddbPlanchetteOfAdelaDruskenvald";
  }

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const activities: IDDBAdditionalActivity[] = [
      itemFeature(PlanchetteOfAdelaDruskenvald.WARD, {
        condition: "When you take Radiant damage, the star-sigils on the planchette shed light",
        duration: activityDuration({ units: "minute", value: "1" }),
        effects: true,
      }),
    ];
    if (this.veryRare) {
      activities.push(itemFeature("Spirit Ward", {
        condition: "You fail a saving throw against the Magic Jar spell or possession (such as by a ghost): succeed instead",
        charges: "3",
      }));
    }
    return activities;
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    // DDB's root record carries no modifiers, so the Rare Radiant Resistance is added here
    const rootEffects: IDDBEffectHint[] = this.isRoot
      ? [{
        name: "Starlight Ward: Radiant Resistance",
        options: { transfer: true, durationSeconds: null, expiry: null, description: "Resistance to Radiant damage." },
        changes: [helper.damageResistanceChange("radiant")],
      }]
      : [];
    return [
      ...rootEffects,
      {
        name: PlanchetteOfAdelaDruskenvald.WARD,
        activityMatch: PlanchetteOfAdelaDruskenvald.WARD,
        options: {
          transfer: false,
          durationSeconds: 60,
          description: "The planchette sheds Bright Light in a 10-foot radius and Dim Light for an additional 10 feet.",
        },
        changes: [
          helper.upgradeChange("20", 20, "token.light.dim"),
          helper.upgradeChange("10", 20, "token.light.bright"),
          helper.overrideChange("#dfe6ff", 20, "token.light.color"),
          helper.overrideChange("0.3", 20, "token.light.alpha"),
        ],
      },
    ];
  }

  override get override(): IDDBOverrideData {
    const [max, formula] = this.legendary
      ? ["13", "1d12 + 1"]
      : this.veryRare ? ["9", "1d8 + 1"] : ["5", "1d4 + 1"];
    return {
      ...itemUses(this, max, [{ period: "dusk", type: "formula", formula }]),
      ...this.rootOverride,
    };
  }

  override async cleanup(): Promise<void> {
    // the root carries every rarity's casts but builds at Rare
    if (this.isRoot) removeItemCasts(this.data, ["Find Traps", "Sending", "Divination", "Contact Other Plane", "Etherealness"]);
  }

}
