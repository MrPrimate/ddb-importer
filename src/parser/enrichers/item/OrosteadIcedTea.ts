import DDBEnricherData from "../data/DDBEnricherData";
import { itemCast, itemCastId, itemFeature, itemHeal, itemUses, setItemCastDetails, setItemCastManualUse } from "./_ItemActivities";
import { actionActivation, activityDuration, activityRoll, instantDuration } from "../data/ActivityShapes";

type TTea = "common" | "veryRare";

/**
 * Orostead Iced Tea (The Griffon's Saddlebag: Book Two): DDB's root (both teas), and a record per
 * tea. A tea holds 6 + 1d4 sips (10, rolled at its maximum), one per action; delete it by hand once
 * the last sip's benefit is used.
 * - Common: each sip rolls a d8 for a harmless sensory effect (Sip (Common)), lasting up to 1 minute.
 * - Very rare: each sip rolls a d8 for a benefit, none twice before a long rest unless rolled as
 *   the 7 (Sip (Very Rare)): +2 to Strength or Dexterity checks, saves and weapon attack and damage
 *   rolls using it (1, 2), 2d10 + 20 temporary hit points (3, Refreshing Vigor), +2 to Intelligence,
 *   Wisdom or Charisma checks and saves and, when it is your spellcasting ability, spell attacks and
 *   save DC (4 to 6), all for 1 hour; a free pick (7); or spell slots of up to 8 combined levels, none
 *   6th or higher, and with none expended a 6th-level fireball (DC 16) within 8 hours (8).
 * DDB's always-on +2 to every check and save, and its touch utility, are replaced.
 */
export default class OrosteadIcedTea extends DDBEnricherData {

  static SIP_VERY_RARE = "Sip (Very Rare)";

  get teas(): TTea[] {
    const name = this.ddbName;
    if (name.includes("(Common)")) return ["common"];
    if (name.includes("(Very Rare)")) return ["veryRare"];
    return ["common", "veryRare"];
  }

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const activities: IDDBAdditionalActivity[] = [];
    if (this.teas.includes("common")) {
      activities.push(itemFeature("Sip (Common)", {
        activationType: "action",
        condition: "Roll on the common table: 1 drenched in illusory salt water; 2 overwhelmingly warm or cold (50% each); 3 frozen in place for 1 second; 4 the effect of speak with animals; 5 teleport 5 feet to an unoccupied space; 6 your clothing turns shades of gray; 7 static shocks on touch; 8 skin, hair and eye colours inverted, and you grow (even) or shrink (odd) by a d12 in inches. Effects last 1 minute",
        charges: "1",
        duration: activityDuration({ units: "minute", value: "1" }),
        roll: activityRoll({ formula: "1d8", name: "Common Effect" }),
      }));
    }
    if (this.teas.includes("veryRare")) {
      activities.push(
        itemFeature(OrosteadIcedTea.SIP_VERY_RARE, {
          activationType: "action",
          condition: "Roll on the very rare table and apply the matching effect (you can't gain the same benefit again until you finish a long rest): 1 Strength, 2 Dexterity, 3 Refreshing Vigor, 4 Intelligence, 5 Wisdom, 6 Charisma, 7 choose any benefit, even one already gained, 8 Spell Slot Recovery",
          charges: "1",
          duration: activityDuration({ units: "hour", value: "1" }),
          roll: activityRoll({ formula: "1d8", name: "Very Rare Benefit" }),
          effects: true,
        }),
        itemHeal("Refreshing Vigor", DDBEnricherData.basicDamagePart({ number: 2, denomination: 10, bonus: "20", types: ["temphp"] }), {
          condition: "A very rare sip rolls a 3, or a 7 and you choose this benefit",
          selfTarget: true,
          data: { duration: instantDuration() },
        }),
        itemFeature("Spell Slot Recovery", {
          condition: "A very rare sip rolls an 8, or a 7 and you choose this benefit: recover expended spell slots with a combined level of 8 or less, none 6th level or higher (by hand). With no expended slots, you can cast the tea's fireball once within the next 8 hours instead",
        }),
        itemCast("Fireball", { level: 6, dc: 16 }),
      );
    }
    return activities;
  }

  override get effects(): IDDBEffectHint[] {
    if (!this.teas.includes("veryRare")) return [];
    const helper = DDBEnricherData.ChangeHelper;
    const options = (description: string) => ({ transfer: false, durationSeconds: 3600, description });
    const checkAndSave = (ability: string) => [
      helper.unsignedAddChange("2", 20, `system.abilities.${ability}.check.roll.bonus`),
      helper.unsignedAddChange("2", 20, `system.abilities.${ability}.save.roll.bonus`),
    ];
    const weapon = (ability: string) => {
      const conditions = [helper.WEAPON_ATTACK_FILTER, { k: "roll.ability", o: "exact", v: ability } as IEffectChangeFilter];
      return [helper.ruleBonusChange("attack", "2", { conditions }), helper.ruleBonusChange("damage", "2", { conditions })];
    };
    // only when the ability is your spellcasting ability
    const spellcasting = (ability: string) => {
      const conditions = helper.conditions({ k: "attributes.spellcasting", o: "exact", v: ability });
      return ["system.rolls.attack.msak.bonus", "system.rolls.attack.rsak.bonus", "system.bonuses.spell.dc"]
        .map((key) => ({ ...helper.unsignedAddChange("2", 20, key), conditions }));
    };
    const label: Record<string, string> = { str: "Strength", dex: "Dexterity", int: "Intelligence", wis: "Wisdom", cha: "Charisma" };
    return [
      ...[["str", 1], ["dex", 2]].map(([ability, roll]) => ({
        name: `Orostead Iced Tea: ${label[ability]} (${roll})`,
        activityMatch: OrosteadIcedTea.SIP_VERY_RARE,
        changes: [...checkAndSave(`${ability}`), ...weapon(`${ability}`)],
        options: options(`For 1 hour, +2 to ${label[ability]} ability checks and saving throws, and to attack and damage rolls for weapons that use ${label[ability]}.`),
      })),
      ...[["int", 4], ["wis", 5], ["cha", 6]].map(([ability, roll]) => ({
        name: `Orostead Iced Tea: ${label[ability]} (${roll})`,
        activityMatch: OrosteadIcedTea.SIP_VERY_RARE,
        changes: [...checkAndSave(`${ability}`), ...spellcasting(`${ability}`)],
        options: options(`For 1 hour, +2 to ${label[ability]} ability checks and saving throws. If ${label[ability]} is your spellcasting ability, also +2 to your spell attack rolls and spell save DC.`),
      })),
    ];
  }

  override get override(): IDDBOverrideData {
    // not destroyed with the last sip: Refreshing Vigor and the fireball are used after it
    return { ...itemUses(this, "10"), retainActivityUseSpent: true };
  }

  override async cleanup(): Promise<void> {
    if (!this.teas.includes("veryRare")) return;
    setItemCastDetails(this.data, {
      "Fireball": { activation: actionActivation("A very rare sip rolls an 8 (or a 7 choosing it) and you have no expended spell slots: restore this use by hand, then cast it once within the next 8 hours") },
    });
    // one use, starting spent: only a sip makes it available (a re-import keeps the spent count)
    setItemCastManualUse(this.data, ["Fireball"]);
    const fireball = this.data.system?.activities?.[itemCastId("Fireball")] as I5eActivity | undefined;
    if (fireball?.uses) fireball.uses.spent = 1;
  }

}
