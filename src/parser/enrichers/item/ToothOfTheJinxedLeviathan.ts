import DDBEnricherData from "../data/DDBEnricherData";
import CrookedMoonRelic from "./_CrookedMoonRelic";
import { itemFeature, itemProperty } from "./_ItemActivities";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Tooth of the Jinxed Leviathan (The Crooked Moon Part One), a relic dagger and Spellcasting Focus
 * whose +1 to +3 is DDB's magic bonus.
 *
 * - Jinx of Dire Fortune (all): a Bonus Action Charisma save at DC 16 + the bonus against a creature
 *   within 60 feet, jinxed for a minute on a failure; on a success you make the same save.
 * - Exposed Weak Spot and Steal Unluck (Very Rare+): the tooth's critical range is 19-20; a Reaction
 *   negating an enemy's Advantage, usable again once a creature rolls a 1 (by hand).
 * - Strange Fortunes (Legendary) is described: its stacking damage bonus is tracked by hand.
 */
export default class ToothOfTheJinxedLeviathan extends CrookedMoonRelic {

  static JINX = "Jinx of Dire Fortune";

  static BACKLASH = "Jinx of Dire Fortune: Backlash";

  get relicKey(): string {
    return "ddbToothOfTheJinxedLeviathan";
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get activity(): IDDBActivityData {
    // dnd5e 6 weapons hold the critical threshold on the attack activity, not the item
    return { noeffect: true, ...(this.veryRare ? { data: { attack: { critical: { threshold: 19 } } } } : {}) };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const minute = { duration: activityDuration({ units: "minute", value: "1" }) } as Partial<I5eActivity>;
    const save = { ability: ["cha"], formula: `${this.dc}` };
    const activities: IDDBAdditionalActivity[] = [
      itemProperty(ToothOfTheJinxedLeviathan.JINX, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        activationType: "bonus",
        save,
        condition: "A creature you can see within 60 feet; not while another creature is jinxed by the tooth",
        range: { value: "60", units: "ft" },
        data: minute,
      }),
      itemProperty(ToothOfTheJinxedLeviathan.BACKLASH, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        save,
        condition: "The target succeeded on its Jinx of Dire Fortune save: you make the same saving throw",
        selfTarget: true,
        data: minute,
      }),
    ];
    if (this.veryRare) {
      activities.push(itemFeature("Steal Unluck", {
        activationType: "reaction",
        condition: "An enemy you can see within 60 feet makes a D20 Test with Advantage: negate the Advantage. Not again until a creature you can see rolls a 1 on a D20 Test",
        targetCreature: true,
        range: { value: "60", units: "ft" },
      }));
    }
    return activities;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Jinxed",
        activitiesMatch: [ToothOfTheJinxedLeviathan.JINX, ToothOfTheJinxedLeviathan.BACKLASH],
        options: {
          transfer: false,
          durationSeconds: 60,
          description: "When the jinxed creature makes a D20 Test and rolls an even number on the d20, it must reroll the d20 and use the new roll.",
        },
      },
    ];
  }

  override get override(): IDDBOverrideData {
    return this.rootOverride;
  }

}
