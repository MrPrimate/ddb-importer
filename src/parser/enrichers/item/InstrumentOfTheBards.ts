import DDBEnricherData from "../data/DDBEnricherData";
import {
  itemCast, itemCastSpellName, itemText, removeItemSpellListEntries, setItemCastUses, shippedItemSpellNames,
} from "./_ItemActivities";

/**
 * The Instruments of the Bards: each spell once per dawn from its own use, a cantrip included. DDB ships the Ollamh Harp
 * with Control Water where its text names Control Weather, so a shipped spell the text does not name
 * is replaced by the one it does.
 */
export default class InstrumentOfTheBards extends DDBEnricherData {

  /** DDB's wrong item spell, and the spell the text names in its place. */
  static SPELL_SWAPS: Record<string, string> = {
    "Control Water": "Control Weather",
  };

  /** The swaps that apply: DDB ships the wrong spell and the text names only the right one. */
  get spellSwaps(): [string, string][] {
    const shipped = shippedItemSpellNames(this);
    // 2014 text prints spell names in lower case
    const text = itemText(this).toLowerCase();
    return Object.entries(InstrumentOfTheBards.SPELL_SWAPS)
      .filter(([wrong, right]) => shipped.includes(wrong) && !text.includes(wrong.toLowerCase()) && text.includes(right.toLowerCase()));
  }

  override get override(): IDDBOverrideData {
    return { retainActivityUseSpent: true };
  }

  // the psychic damage save is for a creature playing the instrument without being attuned to it; dnd5e
  // still hides the casts until it is attuned
  override get activity(): IDDBActivityData {
    return {
      noConsumeTargets: true,
      data: { visibility: { requireMagic: false } },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    // the other ruleset's printing when this one's is missing, so the wrong spell still goes
    return this.spellSwaps.map(([, right]) => {
      const cast = itemCast(right, { perPeriod: "dawn" });
      return { ...cast, overrides: { ...cast.overrides, addSpellUuidAnyRules: true } };
    });
  }

  // The swap is read from the text and the built casts: the wrong cast goes once the right one
  // exists and links a spell, or when neither links. A right cast the compendium could not link
  // goes when the wrong one links, which keeps a usable cast.
  override async cleanup(): Promise<void> {
    const text = itemText(this).toLowerCase();
    const activities = (this.data as { system?: { activities?: Record<string, I5eActivity> } }).system?.activities ?? {};
    const casts = Object.entries(activities).filter(([, activity]) => activity.type === "cast");
    const linked = (activity: I5eActivity) => Boolean((activity as I5eCastActivity).spell?.uuid);
    const swaps = Object.entries(InstrumentOfTheBards.SPELL_SWAPS)
      .filter(([bad, right]) => !text.includes(bad.toLowerCase()) && text.includes(right.toLowerCase()));
    for (const [bad, right] of swaps) {
      const rightCasts = casts.filter(([, activity]) => itemCastSpellName(activity) === right);
      const badCasts = casts.filter(([, activity]) => itemCastSpellName(activity) === bad);
      const rightLinked = rightCasts.some(([, activity]) => linked(activity));
      // with neither spell linked, the right cast stays and the item parse makes it a "Cast <Spell>"
      // utility (DDBItem #convertMissingSpellCasts), rather than the wrong spell's
      const neitherLinked = !rightLinked && !badCasts.some(([, activity]) => linked(activity));
      const remove = rightLinked || neitherLinked ? badCasts : rightCasts;
      for (const [id] of remove) delete activities[id];
      // DDB's wrong spell would stay on the spell list when the compendium lacks it
      if (rightLinked || neitherLinked) removeItemSpellListEntries(this, [bad]);
    }
    // the text limits every spell, so a cantrip is once per dawn too (Fochlucan Bandore's Shillelagh)
    const atWill = Object.values(activities)
      .filter((activity) => activity.type === "cast" && !activity.uses?.max)
      .map((activity) => itemCastSpellName(activity));
    setItemCastUses(this.data, { limited: atWill, period: "dawn" });
  }

}
