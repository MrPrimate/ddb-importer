import DDBEnricherData from "../data/DDBEnricherData";
import type DDBItem from "../../item/DDBItem";
import WeaponProperties from "./_WeaponProperties";
import { itemActivityId, itemCast, itemProperty, longRangeNote, setShotRange, textDC } from "./_ItemActivities";
import { rarityAtLeast } from "./_RarityTier";
import { activityTemplate, attackPatch, rangePatch, selfRange } from "../data/ActivityShapes";

/**
 * Sunwing Bow (Heliana's Guide to Monster Hunting: Part 2), every bow and crossbow record. DDB's
 * magic bonus (+1 to +3) and its 3 charges stand. Sunshot is the weapon's attack with a radiant
 * arrow of its own in sunlight: the weapon's die, modifier and magic bonus as radiant damage (DDB's
 * radiant damage type would have made every shot radiant), marking the target for an hour. The
 * Optional Attunement properties are hidden until attuned: Solar Beam, a 60-foot line for a
 * Dexterity save (DC and dice from the record), and Very Rare's Daylight, a charge for the daylight
 * spell where one attack's arrow strikes, at the bow's range. Sunshot is set to fire with no
 * ammunition chosen. The Uncommon record has neither. The text's base item is the Rare one, so
 * DDB's unsuffixed record reads as Rare.
 */
export default class SunwingBow extends WeaponProperties {

  get magicBonus(): number {
    const modifier = ((this.ddbParser as DDBItem | undefined)?.ddbDefinition?.grantedModifiers ?? [])
      .find((mod) => mod.type === "bonus" && mod.subType === "magic");
    return Number(modifier?.value ?? 0);
  }

  get sunshot(): IDDBAdditionalActivity | null {
    const damage = (this.ddbParser as DDBItem | undefined)?.ddbDefinition?.damage;
    if (!damage?.diceCount || !damage.diceValue) return null;
    const bonus = this.magicBonus ? `@mod + ${this.magicBonus}` : "@mod";
    return itemProperty("Sunshot", DDBEnricherData.ACTIVITY_TYPES.ATTACK, {
      damageParts: [DDBEnricherData.basicDamagePart({ number: damage.diceCount, denomination: damage.diceValue, bonus, types: ["radiant"] })],
      activationType: "action",
      condition: "While in sunlight, draw the bowstring without nocking ammunition: the weapon creates a radiant arrow, which vanishes after it hits or misses. A creature that takes radiant damage from the bow is marked for 1 hour, leaving an invisible trail seen with truesight or detect magic",
      noeffect: true,
      // the bow's normal and long range, which an overridden activity range would hide
      data: {
        attack: attackPatch({ ability: "", type: "ranged", classification: "weapon" }),
        range: rangePatch({ override: false }),
      } as Partial<I5eActivity>,
    });
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const text = this.text;
    const dc = textDC(text, /DC (\d+) Dexterity saving throw/i, "15");
    const dice = Number((/taking (\d+)d8 radiant/i).exec(text)?.[1] ?? 3);
    const beam = itemProperty("Solar Beam", DDBEnricherData.ACTIVITY_TYPES.SAVE, {
      save: { ability: ["dex"], dc: dc },
      damageParts: [DDBEnricherData.basicDamagePart({ number: dice, denomination: 8, types: ["radiant"] })],
      onSave: "half",
      activationType: "action",
      charges: "1",
      condition: "A beam of solar energy from you: each creature in the line",
      template: activityTemplate({ type: "line", size: "60", width: "5" }),
      range: selfRange(),
      noeffect: true,
    });
    // the Uncommon record has no Optional Attunement properties
    const hasBeam = (/Solar Beam/).test(text);
    const result = [this.sunshot, hasBeam ? beam : null]
      .filter((activity): activity is IDDBAdditionalActivity => activity !== null);
    if (hasBeam && rarityAtLeast(this.recordName, "very rare", "rare")) {
      const daylight = itemCast("Daylight", { charges: 1 });
      foundry.utils.setProperty(daylight, "overrides.data.activation", {
        type: "special",
        value: null,
        condition: `Use one attack of your Attack action to fire a radiant arrow at a surface within range: daylight centred where it strikes, for 1 hour${longRangeNote(this)}`,
        override: true,
      });
      setShotRange(this, daylight);
      result.push(daylight);
    }
    for (const activity of result.filter((activity) => activity.init?.name !== "Sunshot")) {
      foundry.utils.setProperty(activity, "overrides.data.visibility.requireAttunement", true);
    }
    return result;
  }

  override get override(): IDDBOverrideData {
    return {
      ...this.textCharges,
      // dnd5e preselects the first ammunition in the inventory unless the activity remembers a choice;
      // Sunshot fires the arrow it creates, so it remembers none
      func: ({ enricher }) => {
        foundry.utils.setProperty(enricher.data, `flags.dnd5e.last.${itemActivityId("Sunshot")}.ammunition`, "");
      },
    };
  }

}
