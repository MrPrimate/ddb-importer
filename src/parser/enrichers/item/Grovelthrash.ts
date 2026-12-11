import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { dropAutoChanges, itemCast, itemProperty, optinSkillAdvantage, setItemCastDetails, setItemCastUses, shippedItemSpellNames } from "./_ItemActivities";
import { actionActivation, feetRange, instantDuration, limitedUses } from "../data/ActivityShapes";

/**
 * Grovelthrash, an Arm of the Betrayers (Explorer's Guide to Wildemount; Dormant, Awakened, Exalted,
 * the unsuffixed record carrying the exalted text). Dormant: +1 (DDB's), Abyssal and Infernal, an
 * optional extra 2d6 bludgeoning on a hit that costs the wielder 1d6 psychic, double damage to
 * objects, and Advantage on Insight checks to discern a lie. Awakened: +2, a burrowing speed (DDB's),
 * and once per dawn (its own use) a reaction dealing psychic damage equal to an attack's damage
 * back to an attacker within 30 feet. Exalted: +3, an extra 2d6 bludgeoning below half hit points,
 * tunnelling through rock, and earthquake, meld into stone and stone shape (save DC 17) each once
 * per dawn. The parser's restricted attack for the self damage is replaced.
 */
export default class Grovelthrash extends WeaponProperties {

  static SPELLS = ["Earthquake", "Meld into Stone", "Stone Shape"];

  override get activity(): IDDBActivityData {
    return {
      noeffect: true,
      primaryOnly: true,
      data: {
        duration: instantDuration(),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const helper = DDBEnricherData;
    const shipped = shippedItemSpellNames(this);
    return [
      itemProperty("Painful Strike", helper.ACTIVITY_TYPES.DAMAGE, {
        condition: "When you hit with an attack using the warhammer, you can deal the extra damage; if you do, you take 1d6 psychic damage (Painful Backlash)",
        damageParts: [helper.basicDamagePart({ number: 2, denomination: 6, type: "bludgeoning" })],
        noeffect: true,
      }),
      itemProperty("Painful Backlash", helper.ACTIVITY_TYPES.DAMAGE, {
        condition: "After you deal Painful Strike's extra damage",
        damageParts: [helper.basicDamagePart({ number: 1, denomination: 6, type: "psychic" })],
        selfTarget: true,
        noeffect: true,
      }),
      ...(this.stage >= 1
        ? [itemProperty("Retaliation", helper.ACTIVITY_TYPES.DAMAGE, {
          activationType: "reaction",
          condition: "A creature you can see within 30 feet hits you with an attack while you wield the warhammer: add the damage you took as a situational bonus",
          // the damage taken is only known at the table, so it is entered as the roll's bonus
          damageParts: [helper.basicDamagePart({ customFormula: "0", type: "psychic" })],
          range: feetRange("30"),
          uses: limitedUses({ max: "1", period: "dawn" }),
          noeffect: true,
        })]
        : []),
      ...(this.stage >= 2
        ? [
          itemProperty("Desperate Fury", helper.ACTIVITY_TYPES.DAMAGE, {
            condition: "When you hit while you have fewer hit points than half your hit point maximum",
            damageParts: [helper.basicDamagePart({ number: 2, denomination: 6, type: "bludgeoning" })],
            noeffect: true,
          }),
          ...Grovelthrash.SPELLS
            .filter((spell) => !shipped.includes(spell))
            .map((spell) => itemCast(spell, { dc: 17, perPeriod: "dawn" })),
        ]
        : []),
    ];
  }

  override async cleanup(): Promise<void> {
    if (this.stage < 2) return;
    const data = this.data as { system?: { activities?: Record<string, I5eActivity> } };
    setItemCastUses(data, { limited: Grovelthrash.SPELLS, period: "dawn" });
    setItemCastDetails(data, Object.fromEntries(Grovelthrash.SPELLS.map((spell) => [
      spell,
      { dc: 17, activation: actionActivation("Using the warhammer") },
    ])));
  }

  // each property has its own once-per-dawn use, and a munch that ships the spells clears the
  // item's. DDB gives the unsuffixed record unconditional Insight Advantage, rebuilt as an opt-in
  override get override(): IDDBOverrideData {
    return {
      retainActivityUseSpent: true,
      ...this.noItemUses,
      func: ({ enricher }) => dropAutoChanges(enricher.data, ["system.skills.ins.roll.mode"]),
    };
  }

  override get effects(): IDDBEffectHint[] {
    return optinSkillAdvantage(
      "Grovelthrash: Discern Lies",
      "ins",
      "Insight check to discern a lie spoken in a language you understand",
      "While holding the warhammer, you have Advantage on Wisdom (Insight) checks made to discern a lie spoken in a language you understand.",
    );
  }

}
