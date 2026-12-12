import DDBEnricherData from "../data/DDBEnricherData";
import { itemCheck, itemProperty, itemUses } from "./_ItemActivities";
import { rarityValue } from "./_RarityTier";
import { activitySave, damagePatch, instantDuration, specialRange, targetPatch, templatePatch, touchRange } from "../data/ActivityShapes";

/**
 * Blast Disk (Exploring Eberron), every rarity record. Trigger is the Magic action that activates it
 * (time, proximity or impact, described). Explosive is the payload most disks carry: a DC 13
 * Dexterity save in a 20-foot-radius sphere on the disk for 2d10 damage of the type set when it was
 * made, half on a success (DDB's parse had no damage type); a spell payload is described, with the
 * disk's own DC and attack bonus by rarity (+6, +8), which DDB granted the bearer as a spell attack
 * bonus. The disk's single charge is spent by the blast; a Common disk is then inert, the others
 * recharge at dawn. Identify and Disarm are the Arcana and thieves' tools checks against the disk's
 * DC (13, 14, 16). DDB's unsuffixed record reads as Common.
 */
export default class BlastDisk extends DDBEnricherData {

  get recordName(): string {
    return this.ddbName;
  }

  get dc(): string {
    return rarityValue(this.recordName, { common: "13", uncommon: "14", rare: "16" });
  }

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Explosive",
      activationType: "special",
      activationCondition: "The activated disk is triggered. A disk with another payload produces its spell effect instead: save DC and attack bonus as the disk's rarity",
      overrideActivation: true,
      addItemConsume: true,
      itemConsumeValue: "1",
      data: {
        save: activitySave({ ability: ["dex"], dc: "13" }),
        damage: damagePatch({
          onSave: "half",
          parts: [DDBEnricherData.basicDamagePart({ number: 2, denomination: 10, types: DDBEnricherData.allDamageTypes() })],
        }),
        range: specialRange("Centred on the disk"),
        target: targetPatch({
          type: "creature",
          count: "",
          choice: false,
          special: "",
          template: templatePatch({ count: "", contiguous: false, type: "sphere", size: "20", units: "ft" }),
          override: true,
        }),
        duration: instantDuration(),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemProperty("Trigger", DDBEnricherData.ACTIVITY_TYPES.UTILITY, {
        activationType: "action",
        condition: "A spellcaster touching the disk activates it: a time delay of up to 10 minutes, a proximity trigger 30 seconds later, or detonation on impact (thrown or dropped)",
        range: touchRange(),
        noeffect: true,
      }),
      itemCheck("Identify", { ability: "int", skill: "arc", dc: this.dc, condition: "Studying the disk's surface identifies its payload", self: true }),
      itemCheck("Disarm", {
        ability: "dex",
        // a check activity's associated list takes tool keys too, so tool proficiency applies
        skill: "thief",
        dc: this.dc,
        condition: "Requires proficiency in Arcana, with thieves' tools. Failing by 5 or more detonates it; a success expends a charge",
        self: true,
      }),
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get override(): IDDBOverrideData {
    const common = rarityValue(this.recordName, { common: true, uncommon: false, rare: false });
    return itemUses(this, "1", common ? [] : [{ period: "dawn", type: "recoverAll", formula: "" }]);
  }

}
