import DDBEnricherData from "../data/DDBEnricherData";
import CrookedMoonRelic from "./_CrookedMoonRelic";
import { itemProperty, removeItemCasts, setItemCastDetails, setItemCastUses } from "./_ItemActivities";
import { activityDuration, instantDuration } from "../data/ActivityShapes";

/**
 * Veil of the Weeping Widow (The Crooked Moon Part One), a relic whose Wisdom check and save bonus
 * and Psychic Resistance DDB's records carry.
 *
 * - Sense Grief (all): DDB's Detect Thoughts cast at will at DC 16 + the bonus.
 * - Psychic Shock and Thought Worm (Very Rare+): a Reaction dealing 2d8 Psychic to a creature that
 *   forces such a save (no limit; DDB's parse gave it one use); DDB's Modify Memory cast at the
 *   same DC, once per dusk.
 * - Psychic Storm and Veiled Countenance (Legendary): an extra Reaction for Psychic Shock
 *   (described); a Divination caster targeting you makes a DC 19 Wisdom save or takes 6d8 Psychic
 *   and is Incapacitated for a minute, repeating the save at the end of each turn.
 */
export default class VeilOfTheWeepingWidow extends CrookedMoonRelic {

  static COUNTENANCE = "Veiled Countenance";

  get relicKey(): string {
    return "ddbVeilOfTheWeepingWidow";
  }

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get clearAutoStatusEffect(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const instant = { duration: instantDuration() } as Partial<I5eActivity>;
    const activities: IDDBAdditionalActivity[] = [];
    if (this.veryRare) {
      activities.push(itemProperty("Psychic Shock", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        activationType: "reaction",
        damageParts: [DDBEnricherData.basicDamagePart({ number: 2, denomination: 8, types: ["psychic"] })],
        condition: "A creature forces you to make a saving throw against Psychic damage, or to avoid or end the Charmed or Frightened condition",
        range: { value: null, units: "spec", special: "The creature forcing the save" },
        noeffect: true,
        data: instant,
      }));
    }
    if (this.legendary) {
      activities.push(itemProperty(VeilOfTheWeepingWidow.COUNTENANCE, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        save: { ability: ["wis"], formula: "19" },
        damageParts: [DDBEnricherData.basicDamagePart({ number: 6, denomination: 8, types: ["psychic"] })],
        condition: "You are the target of a Divination spell: its caster",
        range: { value: null, units: "spec", special: "The Divination spell's caster" },
        data: { duration: activityDuration({ units: "minute", value: "1" }) } as Partial<I5eActivity>,
      }));
    }
    return activities;
  }

  override get effects(): IDDBEffectHint[] {
    if (!this.legendary) return [];
    return [
      {
        name: VeilOfTheWeepingWidow.COUNTENANCE,
        activityMatch: VeilOfTheWeepingWidow.COUNTENANCE,
        statuses: ["Incapacitated"],
        options: {
          transfer: false,
          durationSeconds: 60,
          description: "Incapacitated for 1 minute; repeats the DC 19 Wisdom save at the end of each of its turns, ending the effect on a success.",
        },
      },
    ];
  }

  override get override(): IDDBOverrideData {
    return { ...this.rootOverride, retainActivityUseSpent: true };
  }

  override async cleanup(): Promise<void> {
    // the root carries every rarity's casts but builds at Rare
    if (this.isRoot) removeItemCasts(this.data, ["Modify Memory"]);
    setItemCastUses(this.data, { limited: ["Modify Memory"], period: "dusk", unlimited: ["Detect Thoughts"] });
    setItemCastDetails(this.data, {
      "Detect Thoughts": { dc: this.dc },
      "Modify Memory": {
        dc: this.dc,
        activation: { type: "action", value: 1, condition: "On a failed save you can implant a parasite: you know the distance and direction to the target, and can cast Divination and Enchantment spells on it as if in range and sight. Greater Restoration or Heal ends it" },
      },
    });
  }

}
