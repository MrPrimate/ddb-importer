import DDBEnricherData from "../data/DDBEnricherData";
import {
  castFallbacks, dropCastFallbacks, itemCast, optinSaveAdvantage, optinSkillAdvantage, setItemCastDetails, setItemCastUses,
  shippedItemSpellNames,
} from "./_ItemActivities";

/**
 * Night Messenger's Coat (Tales from the Shadows), worn:
 * - Shadow-touched Steed: find steed at will, the summoning taking 1 round (dnd5e has no round
 *   activation, so an action with the timing in its condition); always a fey, the same mount every
 *   time, which vanishes if the coat comes off (the condition says so: the spell offers all three
 *   creature types).
 * - Shadow Sense: Advantage on Survival checks to navigate or avoid getting lost in the Shadow Realm.
 * - Incorruptible: Advantage on saves to resist shadow corruption.
 * Both Advantages are AC5e opt-ins, with disabled transfer effects without AC5e. The parsed utility
 * was the steed's summoning, which the cast replaces.
 */
export default class NightMessengersCoat extends DDBEnricherData {

  static SPELL = "Find Steed";
  static CONDITION = "While wearing the coat; summoning takes 1 round; the mount is always a shadow-touched fey (choose Fey), the same one each time, which vanishes if you remove the coat, and other find steed castings fail while you wear it";

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      ...castFallbacks([{ spell: NightMessengersCoat.SPELL, condition: NightMessengersCoat.CONDITION }]),
      ...(shippedItemSpellNames(this).includes(NightMessengersCoat.SPELL) ? [] : [itemCast(NightMessengersCoat.SPELL)]),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      ...optinSkillAdvantage(
        "Night Messenger's Coat: Shadow Sense",
        "sur",
        "Survival check to navigate or avoid getting lost in the Shadow Realm",
        "Advantage on Wisdom (Survival) checks made to navigate or avoid getting lost in the Shadow Realm.",
      ),
      ...optinSaveAdvantage(
        "Night Messenger's Coat: Incorruptible",
        "Save to resist shadow corruption",
        "Advantage on saving throws made to resist shadow corruption.",
      ),
    ];
  }

  override async cleanup(): Promise<void> {
    setItemCastUses(this.data, { unlimited: [NightMessengersCoat.SPELL] });
    setItemCastDetails(this.data, {
      [NightMessengersCoat.SPELL]: { activation: { type: "action", value: 1, condition: NightMessengersCoat.CONDITION } },
    });
    dropCastFallbacks(this, [NightMessengersCoat.SPELL]);
  }

}
