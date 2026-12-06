import DDBEnricherData from "../data/DDBEnricherData";
import CrookedMoonRelic from "./_CrookedMoonRelic";
import { itemFeature, itemProperty, itemUses } from "./_ItemActivities";

/**
 * Cutlass of Briggsy Kratch (The Crooked Moon Part One), a relic scimitar whose +1 to +3 is DDB's
 * magic bonus.
 *
 * - Raise the Stakes (all): a Bonus Action mark on a creature within 5 feet until the start of your
 *   next turn, once per dusk (the item's use); whoever lands fewer hits while it lasts (both on a
 *   tie) takes 2d10 Psychic, a damage activity of its own. Sea Legs is described.
 * - Double Down and Jinxcraft Panache (Very Rare+): the extra attack is described; the Reaction adds
 *   twice the bonus to AC against the attack (ending after that attack with DAE).
 * - Hex Ward (Legendary): Psychic damage equal to your level to a creature that curses you.
 */
export default class CutlassOfBriggsyKratch extends CrookedMoonRelic {

  static MARK = "Raise the Stakes";

  static PANACHE = "Jinxcraft Panache";

  get relicKey(): string {
    return "ddbCutlassOfBriggsyKratch";
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get activity(): IDDBActivityData {
    return { noeffect: true };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const activities: IDDBAdditionalActivity[] = [
      itemFeature(CutlassOfBriggsyKratch.MARK, {
        activationType: "bonus",
        condition: "Mark a creature within 5 feet; count the hits each of you lands on the other while the mark lasts",
        charges: "1",
        targetCreature: true,
        range: { value: "5", units: "ft" },
        duration: { value: "", units: "spec", special: "Until the start of your next turn" },
        effects: true,
      }),
      itemProperty(`${CutlassOfBriggsyKratch.MARK}: Psychic Damage`, DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        damageParts: [DDBEnricherData.basicDamagePart({ number: 2, denomination: 10, types: ["psychic"] })],
        condition: "When the mark ends: the marked creature if you hit it more times, you if it hit you more times, both of you on a tie",
        range: { value: null, units: "spec", special: "The marked creature or you" },
        noeffect: true,
        data: { duration: { value: "", units: "inst", special: "", override: true } } as Partial<I5eActivity>,
      }),
    ];
    if (this.veryRare) {
      activities.push(itemFeature(CutlassOfBriggsyKratch.PANACHE, {
        activationType: "reaction",
        condition: "A creature that already damaged you this turn hits you with an attack roll: the AC bonus applies against that attack",
        duration: { value: "", units: "spec", special: "Against the triggering attack" },
        effects: true,
      }));
    }
    if (this.legendary) {
      activities.push(itemProperty("Hex Ward", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        damageParts: [DDBEnricherData.basicDamagePart({ customFormula: "@details.level", types: ["psychic"] })],
        condition: "A creature curses you. You also can't be targeted by Divination spells or perceived through magical scrying sensors",
        range: { value: null, units: "spec", special: "The creature that cursed you" },
        noeffect: true,
        data: { duration: { value: "", units: "inst", special: "", override: true } } as Partial<I5eActivity>,
      }));
    }
    return activities;
  }

  override get effects(): IDDBEffectHint[] {
    const effects: IDDBEffectHint[] = [
      {
        name: "Marked: Raise the Stakes",
        activityMatch: CutlassOfBriggsyKratch.MARK,
        options: {
          transfer: false,
          durationSeconds: null,
          expiry: "sourceStart",
          description: "Marked by the Cutlass of Briggsy Kratch: count the hits between the marked creature and the cutlass's wielder until the start of the wielder's next turn.",
        },
      },
    ];
    if (this.veryRare) {
      effects.push({
        name: CutlassOfBriggsyKratch.PANACHE,
        activityMatch: CutlassOfBriggsyKratch.PANACHE,
        daeSpecialDurations: ["isAttacked"],
        options: {
          transfer: false,
          expiry: "turnEnd",
          description: "AC increased against the triggering attack; remove it once the attack resolves.",
        },
        changes: [DDBEnricherData.ChangeHelper.signedAddChange(`${2 * this.bonus}`, 20, "system.attributes.ac.bonus")],
      });
    }
    return effects;
  }

  override get override(): IDDBOverrideData {
    return {
      ...itemUses(this, "1", [{ period: "dusk", type: "recoverAll" }]),
      ...this.rootOverride,
    };
  }

}
