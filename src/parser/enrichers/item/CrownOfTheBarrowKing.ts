import DDBEnricherData from "../data/DDBEnricherData";
import CrookedMoonRelic from "./_CrookedMoonRelic";
import { itemCast, itemFeature, itemProperty, setItemCastUses } from "./_ItemActivities";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Crown of the Barrow King (The Crooked Moon Part One), a relic. DDB's records carry none of its
 * bonus, which applies to spell attack rolls and spell save DCs of Necromancy spells and spells
 * that deal Necrotic damage: the attack bonus is a dnd5e rule bonus on Necromancy spells plus an
 * AC5e bonus on other Necrotic spells, and the DC bonus an AC5e modifyDC on both. Without AC5e a
 * disabled effect of its own raises every spell save DC, to enable while casting such a spell.
 *
 * - Demand of the Dead, Grave Grasp and Necromancer's Call (all): Speak with Dead at will, Chill
 *   Touch at a spell attack bonus of +9, +10 or +11, Animate Dead three times a dusk.
 * - Master of Undeath and Soul Transfer (Very Rare+): the first is described, the second a
 *   no-action use once per dusk.
 * - Compel Undead (Legendary): a DC 19 Wisdom save or Charmed for a minute, ending early once the
 *   Undead is Bloodied. DDB's parse capped it at one use; the text sets no limit.
 */
export default class CrownOfTheBarrowKing extends CrookedMoonRelic {

  static COMPEL = "Compel Undead";

  get relicKey(): string {
    return "ddbCrownOfTheBarrowKing";
  }

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const activities: IDDBAdditionalActivity[] = [
      itemCast("Chill Touch", { attack: 8 + this.bonus }),
    ];
    if (this.veryRare) {
      activities.push(itemFeature("Soul Transfer", {
        condition: "When you drop to 0 Hit Points or fail a Death Saving Throw: move your soul into an Undead you created within 1 mile. Your body dies, you keep only the crown, and the Undead's current Hit Points replace yours",
        period: "dusk",
      }));
    }
    if (this.legendary) {
      activities.push(itemProperty(CrownOfTheBarrowKing.COMPEL, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        activationType: "action",
        save: { ability: ["wis"], formula: "19" },
        condition: "Choose an Undead within 30 feet",
        range: { value: "30", units: "ft" },
        data: { duration: activityDuration({ units: "minute", value: "1" }) } as Partial<I5eActivity>,
      }));
    }
    return activities;
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    const bonus = `${this.bonus}`;
    const effects: IDDBEffectHint[] = [
      {
        name: "Crown of the Barrow King",
        options: {
          transfer: true,
          durationSeconds: null,
          expiry: null,
          description: `+${bonus} to spell attack rolls of Necromancy spells. Spells that deal Necrotic damage also take it: without Automated Conditions 5e, add it by hand for those that aren't Necromancy spells.`,
        },
        changes: [
          helper.ruleBonusChange("attack", bonus, {
            conditions: [helper.SPELL_ATTACK_FILTER, { k: "item.school", o: "exact", v: "nec" }],
          }),
        ],
      },
      {
        name: "Crown of the Barrow King: Necrotic Spell Attacks",
        ac5eOnly: true,
        options: {
          transfer: true,
          durationSeconds: null,
          expiry: null,
          description: `+${bonus} to spell attack rolls of spells that deal Necrotic damage but aren't Necromancy spells.`,
        },
        ac5eChanges: [
          helper.ac5eChange(`bonus=${bonus}; isSpell && item.school !== 'nec' && damageTypes.necrotic`, 20, "flags.automated-conditions-5e.attack.bonus"),
        ],
      },
      {
        name: "Crown of the Barrow King: Necromancy Spell DCs",
        ac5eOnly: true,
        options: {
          transfer: true,
          durationSeconds: null,
          expiry: null,
          description: `+${bonus} to the saving throw DCs of Necromancy spells and spells that deal Necrotic damage.`,
        },
        ac5eChanges: [
          helper.ac5eChange(`bonus=${bonus}; isSpell && (item.school === 'nec' || damageTypes.necrotic)`, 20, "flags.automated-conditions-5e.save.modifyDC"),
        ],
      },
      {
        name: "Crown of the Barrow King: Necromancy Spell DCs",
        ac5eNever: true,
        options: {
          transfer: true,
          disabled: true,
          durationSeconds: null,
          expiry: null,
          description: `+${bonus} to the saving throw DCs of Necromancy spells and spells that deal Necrotic damage. dnd5e can't limit a save DC bonus to those spells, so this raises every spell save DC: enable it while casting one of them.`,
        },
        changes: [helper.signedAddChange(bonus, 20, "system.bonuses.spell.dc")],
      },
    ];
    if (this.legendary) {
      effects.push({
        name: "Compelled",
        activityMatch: CrownOfTheBarrowKing.COMPEL,
        statuses: ["Charmed"],
        options: {
          transfer: false,
          durationSeconds: 60,
          description: "Charmed and obeys the crown's wearer for 1 minute; ends early when the creature is Bloodied.",
        },
      });
    }
    return effects;
  }

  override get override(): IDDBOverrideData {
    return { ...this.rootOverride, retainActivityUseSpent: true };
  }

  override async cleanup(): Promise<void> {
    setItemCastUses(this.data, { limited: ["Animate Dead"], period: "dusk", max: "3", unlimited: ["Speak with Dead"] });
  }

}
