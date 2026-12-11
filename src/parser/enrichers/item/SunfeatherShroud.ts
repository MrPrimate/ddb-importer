import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature, itemProperty } from "./_ItemActivities";
import { rarityAtLeast } from "./_RarityTier";
import { activityDuration, activityRoll, activityTemplate, feetRange, instantDuration, limitedUses, selfRange } from "../data/ActivityShapes";

/**
 * Sunfeather Shroud (Heliana's Guide to Monster Hunting: Part 2). Sunstep, a bonus action in bright
 * light, teleports you up to 60 feet to an unoccupied space in bright light you can see; below Very
 * Rare roll a d6 after (a utility of its own), on a 1 it can't be used until the next dawn. Rare
 * and Very Rare add Blinding Flash, an action: each creature within 15 feet makes a DC 15
 * Constitution save or is Blinded for 1 minute (save ends at the end of each turn), usable again
 * after the shroud spends an hour in bright, direct daylight (its own use, restored by hand). DDB's
 * Advantage on Intimidation and Very Rare's radiant Resistance stand. DDB's unsuffixed record reads
 * as Uncommon.
 */
export default class SunfeatherShroud extends DDBEnricherData {

  static FLASH = "Blinding Flash";

  get recordName(): string {
    return this.ddbName;
  }

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.TELEPORT;
  }

  override get activity(): IDDBActivityData {
    const veryRare = rarityAtLeast(this.recordName, "very rare", "uncommon");
    return {
      name: "Sunstep",
      type: DDBEnricherData.ACTIVITY_TYPES.TELEPORT,
      activationType: "bonus",
      activationCondition: veryRare
        ? "You are in bright light: teleport to an unoccupied space you can see that is also in bright light"
        : "You are in bright light: teleport to an unoccupied space you can see that is also in bright light. Roll a d6 after: on a 1, Sunstep can't be used again until the next dawn",
      overrideActivation: true,
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      data: {
        range: feetRange("60"),
        duration: instantDuration(),
      } as Partial<I5eActivity>,
    };
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get clearAutoStatusEffect(): boolean {
    return true;
  }

  // a teleport activity shows no roll, so the d6 after a Sunstep is its own utility
  get sunstepRoll(): IDDBAdditionalActivity[] {
    if (rarityAtLeast(this.recordName, "very rare", "uncommon")) return [];
    return [itemFeature("Sunstep Roll", {
      condition: "After you use Sunstep: on a 1, Sunstep can't be used again until the next dawn",
      roll: activityRoll({ formula: "1d6", name: "Sunstep" }),
    })];
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (!rarityAtLeast(this.recordName, "rare", "uncommon")) return this.sunstepRoll;
    const flash = itemProperty(SunfeatherShroud.FLASH, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
      save: { ability: ["con"], dc: "15" },
      activationType: "action",
      condition: "The featherfronds erupt in dazzling light: each creature within 15 feet of you. Usable again after the shroud spends at least 1 hour absorbing bright, direct daylight",
      template: activityTemplate({ type: "radius", size: "15" }),
      range: selfRange(),
      data: {
        duration: activityDuration({ units: "minute", value: "1" }),
        // recharged by an hour of daylight, which no rest period models
        uses: limitedUses({ max: "1" }),
      },
    });
    foundry.utils.setProperty(flash, "overrides.noConsumeTargets", false);
    foundry.utils.setProperty(flash, "overrides.addActivityConsume", true);
    return [...this.sunstepRoll, flash];
  }

  override get effects(): IDDBEffectHint[] {
    if (!rarityAtLeast(this.recordName, "rare", "uncommon")) return [];
    return [{
      name: "Blinded",
      activityMatch: SunfeatherShroud.FLASH,
      statuses: ["Blinded"],
      options: { transfer: false, durationSeconds: 60, expiry: null, description: "Blinded by the flash. Repeat the saving throw at the end of each of your turns, ending the effect on a success." },
    }];
  }

}
