import DDBEnricherData from "../data/DDBEnricherData";
import CrookedMoonRelic from "./_CrookedMoonRelic";
import { itemActivityId, itemFeature, itemHeal, setItemCastDetails, setItemCastUses } from "./_ItemActivities";
import { actionActivation, activityDuration, feetRange, instantDuration, specialDuration, specialRange } from "../data/ActivityShapes";

/**
 * Cauldron of the Vermintoll Coven (The Crooked Moon Part One), a relic: a Spellcasting Focus whose
 * saving throw bonus DDB's records carry.
 *
 * - Size Change, Cookpot and Vermincall (all): a 1 minute ritual between Tiny and Medium; food for
 *   ten at a rest, 2d6 Temporary Hit Points each at its end (short rest activation, with a long
 *   rest forward); DDB's Conjure Animals cast, once per dusk.
 * - Fortifying Gorge (Very Rare+): one eater gains +2 AC until the cook finishes a rest.
 * - Coven Abomination (Legendary): a draught giving an extra 1d8 on melee damage for an hour, its
 *   alternative effect also making a smaller drinker Large (midi-qol offers the choice); Coven
 *   Abomination: Agony gives the minute of Incapacitated when it ends. Reach is described.
 */
export default class CauldronOfTheVermintollCoven extends CrookedMoonRelic {

  static COOKPOT = "Cookpot";

  static GORGE = "Fortifying Gorge";

  static ABOMINATION = "Coven Abomination";

  static AGONY = "Coven Abomination: Agony";

  get relicKey(): string {
    return "ddbCauldronOfTheVermintollCoven";
  }

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get clearAutoEffects(): boolean {
    return false;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const cookpotCondition = "As part of a Short or Long Rest, the Medium cauldron feeds up to ten creatures; each that eats gains the Temporary Hit Points at the end of the rest";
    const activities: IDDBAdditionalActivity[] = [
      itemFeature("Size Change", {
        activationType: "minute",
        condition: "Change the cauldron between Tiny (1 lb.) and Medium (80 lb.); as a Medium object it moves 20 feet when you command it on your turn",
      }),
      itemHeal(CauldronOfTheVermintollCoven.COOKPOT, DDBEnricherData.basicDamagePart({ number: 2, denomination: 6, types: ["temphp"] }), {
        activationType: "shortRest",
        condition: cookpotCondition,
        targetCount: "10",
        range: specialRange("Creatures that eat the food"),
        data: { duration: instantDuration() } as Partial<I5eActivity>,
      }),
    ];
    if (this.veryRare) {
      activities.push(itemFeature(CauldronOfTheVermintollCoven.GORGE, {
        condition: "When you use the Cookpot property, one creature of your choice who eats",
        targetCreature: true,
        rangeSpecial: "A creature that ate",
        duration: specialDuration("Until you finish a Short or Long Rest"),
        effects: true,
      }));
    }
    if (this.legendary) {
      const abomination = itemFeature(CauldronOfTheVermintollCoven.ABOMINATION, {
        activationType: "bonus",
        condition: "Drink from the cauldron, or give a draught to a creature within 5 feet. Pick the Large effect for a drinker smaller than Large",
        targetCreature: true,
        range: feetRange("5"),
        duration: activityDuration({ units: "hour", value: "1" }),
        effects: true,
      });
      // the two effects are alternatives by the drinker's size
      foundry.utils.setProperty(abomination, "overrides.data.midiProperties", { chooseEffects: true });
      activities.push(abomination);
      activities.push(itemFeature(CauldronOfTheVermintollCoven.AGONY, {
        activationType: "special",
        condition: "When Coven Abomination ends on the drinker",
        targetCreature: true,
        rangeSpecial: "The drinker",
        duration: activityDuration({ units: "minute", value: "1" }),
        effects: true,
      }));
    }
    activities.push(DDBEnricherData.longRestForward({
      targetId: itemActivityId(CauldronOfTheVermintollCoven.COOKPOT),
      name: CauldronOfTheVermintollCoven.COOKPOT,
      condition: cookpotCondition,
    }));
    return activities;
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    const effects: IDDBEffectHint[] = [];
    if (this.veryRare) {
      effects.push({
        name: CauldronOfTheVermintollCoven.GORGE,
        activityMatch: CauldronOfTheVermintollCoven.GORGE,
        options: {
          transfer: false,
          durationSeconds: null,
          // ends on the eater's rest (a Long Rest fires shortRest too): dnd5e can't expire it on another
          // actor's rest, so a cook resting apart from the eater is handled by hand
          expiry: "shortRest",
          description: "+2 to AC, with hardened, monstrous skin, until the cauldron's user finishes a Short or Long Rest. It ends when you finish one; if the cauldron's user rests without you, remove it then.",
        },
        changes: [helper.signedAddChange("2", 20, "system.attributes.ac.bonus")],
      });
    }
    if (this.legendary) {
      effects.push(
        {
          name: CauldronOfTheVermintollCoven.ABOMINATION,
          activityMatch: CauldronOfTheVermintollCoven.ABOMINATION,
          options: {
            transfer: false,
            durationSeconds: 3600,
            description: "For a drinker already Large or larger: reach increased by 5 feet, and an extra 1d8 damage on melee attacks. When it ends, use Coven Abomination: Agony.",
          },
          changes: ["mwak", "msak"].map((type) => helper.signedAddChange("1d8", 20, `system.rolls.damage.${type}.bonus`)),
        },
        {
          name: `${CauldronOfTheVermintollCoven.ABOMINATION} (Large)`,
          activityMatch: CauldronOfTheVermintollCoven.ABOMINATION,
          options: {
            transfer: false,
            durationSeconds: 3600,
            description: "For a drinker smaller than Large: it becomes Large, its reach increases by 5 feet, and its melee attacks deal an extra 1d8 damage. When it ends, use Coven Abomination: Agony.",
          },
          changes: [
            helper.overrideChange("lg", 30, "system.traits.size"),
            ...["mwak", "msak"].map((type) => helper.signedAddChange("1d8", 20, `system.rolls.damage.${type}.bonus`)),
          ],
        },
        {
          name: CauldronOfTheVermintollCoven.AGONY,
          activityMatch: CauldronOfTheVermintollCoven.AGONY,
          statuses: ["Incapacitated"],
          options: {
            transfer: false,
            durationSeconds: 60,
            description: "Incapacitated for 1 minute as the drinker's bones shrink slower than its flesh.",
          },
        },
      );
    }
    return effects;
  }

  override get override(): IDDBOverrideData {
    return { ...this.rootOverride, retainActivityUseSpent: true };
  }

  override async cleanup(): Promise<void> {
    setItemCastUses(this.data, { limited: ["Conjure Animals"], period: "dusk" });
    setItemCastDetails(this.data, {
      "Conjure Animals": { activation: actionActivation("Spill liquid from the cauldron; the spirits take the form of grotesque insects or rats") },
    });
  }

}
