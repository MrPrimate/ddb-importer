import DDBEnricherData from "../data/DDBEnricherData";
import type DDBItem from "../../item/DDBItem";
import SRDSummonItem from "./SRDSummonItem";
import { itemFeature, itemProperty, itemUses, weaponRange } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Webgrip Bow (The Griffon's Saddlebag: Book Two), every bow record (the name hints) and the
 * "Varies" root: 3 charges back at dawn (the text's). Making a ranged attack you can spend a charge
 * to lace the arrow with silk (Lace Arrow, spent hit or miss); on a hit (Web Shot) the target, and
 * each Medium or smaller creature within 5 feet of a Medium or smaller target, makes a DC 15
 * Dexterity save or is Restrained until the end of your next turn; Huge and larger creatures are
 * unaffected. Once per dawn, an action summons two swarms of insects (spiders) or one giant spider
 * within 10 feet for an hour (the SRD summon table's entry, which this extends, given a dawn use of
 * its own).
 */
export default class WebgripBow extends SRDSummonItem {

  static WEB = "Web Shot";

  get isWeapon(): boolean {
    return (this.ddbParser as DDBItem | undefined)?.parsingType === "weapon";
  }

  // the "Varies" root DDB types as ammunition parses a stray save as its primary
  override get stopDefaultActivity(): boolean {
    return !this.isWeapon;
  }

  override get clearAutoStatusEffect(): boolean {
    return true;
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get activity(): IDDBActivityData {
    return { noeffect: true };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const summons = (super.additionalActivities ?? []).map((summon): IDDBAdditionalActivity => ({
      ...summon,
      build: {
        ...summon.build,
        activationOverride: {
          type: "action",
          value: 1,
          condition: "Holding the bow, speak its command word: two swarms of insects (spiders) or one giant spider appear in unoccupied spaces you can see within 10 feet, friendly to you and your companions. They roll initiative as a group, obey your verbal commands (no action required) and otherwise only defend themselves. A creature disappears at 0 hit points; end them early as a bonus action",
        } as I5eActivityActivation,
      },
      overrides: {
        ...summon.overrides,
        // its own daily use only, not a bow charge
        noConsumeTargets: true,
        addActivityConsume: true,
        data: {
          ...summon.overrides?.data,
          uses: { spent: 0, max: "1", recovery: [{ period: "dawn", type: "recoverAll", formula: "" }] },
        },
      },
    }));
    const activities = [
      // the charge goes as the arrow is fired, hit or miss, so it is not on the save
      itemFeature("Lace Arrow", {
        charges: "1",
        condition: "When you make a ranged attack with the bow, before it hits or misses: lace the ammunition with sticky silk. On a hit, use Web Shot",
      }),
      itemProperty(WebgripBow.WEB, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        save: { ability: ["dex"], formula: "15" },
        condition: "A laced arrow (Lace Arrow) hits: a Medium or smaller target and each Medium or smaller creature within 5 feet of it make the save; a Large target saves alone; Huge or larger creatures are unaffected",
        template: { type: "radius", size: "5", count: "1" },
        range: this.isWeapon ? weaponRange(this) : { value: null, units: "spec", special: "The bow's range" },
        data: { duration: instantDuration() },
      }),
      ...summons,
    ];
    // neither follows every bow hit; midi would otherwise run the web on each one
    for (const activity of activities) {
      foundry.utils.setProperty(activity, "overrides.data.midiProperties", { otherActivityCompatible: false });
    }
    return activities;
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "3", [{ period: "dawn", type: "recoverAll" }]);
  }

  override get effects(): IDDBEffectHint[] {
    return [{
      name: "Webgrip Bow: Webbed",
      activityMatch: WebgripBow.WEB,
      statuses: ["Restrained"],
      options: {
        transfer: false,
        expiry: "sourceEnd",
        description: "Restrained by sticky spider silk until the end of the bow wielder's next turn.",
      },
    }];
  }

}
