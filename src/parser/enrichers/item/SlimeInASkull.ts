import DDBEnricherData from "../data/DDBEnricherData";
import { rarityValue } from "./_RarityTier";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Slime-in-a-Skull (Heliana's Guide to Monster Hunting: Part 1): an action and a charge (DDB's 2,
 * back at dawn) call the ooze within 5 feet for up to an hour: a saddle slime (Uncommon) or a
 * wyrmskull ooze (Very Rare), sharing your initiative and acting after you. Neither is an SRD stat
 * block, so the summon carries a blank profile named for the creature, as the Orc Stone does. At 0
 * hit points it can't be called again for an hour. DDB's unsuffixed record reads as Uncommon.
 */
export default class SlimeInASkull extends DDBEnricherData {

  get recordName(): string {
    return this.ddbName;
  }

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.SUMMON;
  }

  override get activity(): IDDBActivityData {
    const creature = rarityValue(this.recordName, { uncommon: "Saddle Slime", "very rare": "Wyrmskull Ooze" });
    return {
      name: "Summon Ooze",
      type: "summon",
      activationType: "action",
      activationCondition: "Hold the skull: the ooze appears in an unoccupied space within 5 feet, obeys your commands and takes its turn after yours. It returns at 0 hit points (then can't be called for 1 hour) or after 1 hour",
      overrideActivation: true,
      addItemConsume: true,
      noTemplate: true,
      data: {
        summon: { mode: "", prompt: true },
        profiles: [{ name: creature, count: "1" }],
        match: { proficiency: false, attacks: false, saves: false, disposition: true },
        bonuses: { ac: "", hp: "", attackDamage: "", saveDamage: "", healing: "" },
        range: { value: "5", units: "ft", special: "", override: true },
        duration: activityDuration({ units: "hour", value: "1" }),
      } as Partial<I5eActivity>,
    };
  }

}
