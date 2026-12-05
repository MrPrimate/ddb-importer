import DDBEnricherData from "../data/DDBEnricherData";
import { castFallbacks, dropCastFallbacks, itemCast, itemFeature, itemUses, setItemCastCharges, shippedItemSpellNames } from "./_ItemActivities";

const PROTECTED_FROM: TCreatureTypes[] = ["aberration", "celestial", "elemental", "fey", "fiend", "undead"];

/**
 * Spirit-Binding Censer (Arcana Unleashed: Deadfall): 10 charges, 1d6 back at dawn (DDB's, kept spent
 * across a re-import), paying for the Censer Spells table (save DC 18), which DDB ships no item
 * spells for: the banishment cast is the one read from the description and the others are built
 * here, with "Cast <Spell>" utilities when a spell is missing from the compendium. Protective
 * Incense is once per dawn on its own use (the parse spent a charge): a 30-foot Emanation for 1 hour
 * whose chosen creatures take Protection from Evil and Good's benefits from the card (AC5e for the
 * attack Disadvantage, as the spell's enricher), removed by hand when they leave it. Spirit
 * Imprisonment is a reminder; the random properties are the DM's.
 */
export default class SpiritBindingCenser extends DDBEnricherData {

  static INCENSE = "Protective Incense";

  static BANISHMENT = "Banishment";

  // only Banishment calls for a save, so only its cast and fallback carry the DC
  static CASTS: { spell: string; charges: number; dc?: number }[] = [
    { spell: SpiritBindingCenser.BANISHMENT, charges: 4, dc: 18 },
    { spell: "Bless", charges: 1 },
    { spell: "Circle of Power", charges: 5 },
    { spell: "Dispel Magic", charges: 3 },
    { spell: "Remove Curse", charges: 3 },
  ];

  override get activity(): IDDBActivityData {
    return {
      name: SpiritBindingCenser.INCENSE,
      activationType: "action",
      activationCondition: "While holding the censer; ends early when you choose (no action required). The area is Lightly Obscured",
      noConsumeTargets: true,
      addActivityConsume: true,
      data: {
        uses: { spent: 0, max: "1", recovery: [{ period: "dawn", type: "recoverAll", formula: "" }] },
        range: { value: null, units: "self", special: "", override: true },
        target: {
          override: true,
          prompt: true,
          affects: { count: "", type: "creature", choice: true, special: "Creatures of your choice, including you" },
          template: { count: "", contiguous: false, type: "radius", size: "30", width: "", height: "", units: "ft" },
        },
        duration: { value: "1", units: "hour", special: "", override: true },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const shipped = shippedItemSpellNames(this);
    return [
      itemFeature("Spirit Imprisonment", {
        condition: "A creature dies within 30 feet of you while you hold the censer: its soul is trapped in the censer (one at a time) for 100 years or until released as a Magic action, and it can't be restored to life",
      }),
      ...castFallbacks(SpiritBindingCenser.CASTS.map((cast) => ({ ...cast, condition: "While holding the censer" }))),
      ...SpiritBindingCenser.CASTS.filter((cast) => cast.spell !== SpiritBindingCenser.BANISHMENT && !shipped.includes(cast.spell))
        .map((cast) => itemCast(cast.spell, { charges: cast.charges, dc: cast.dc })),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const typeCondition = PROTECTED_FROM
      .map((type) => `rollingActor.creatureType.includes('${type}')`)
      .join(" || ");
    return [
      {
        name: SpiritBindingCenser.INCENSE,
        activityMatch: SpiritBindingCenser.INCENSE,
        options: {
          transfer: false,
          description: "While within the censer's smoke, Aberrations, Celestials, Elementals, Fey, Fiends and Undead have Disadvantage on attack rolls against you, and can't charm, frighten or possess you. If one of them already has, you have Advantage on any new saving throw against that effect.",
        },
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eChange(typeCondition, 20, "flags.automated-conditions-5e.grants.attack.disadvantage"),
        ],
      },
    ];
  }

  override async cleanup(): Promise<void> {
    setItemCastCharges(this.data, SpiritBindingCenser.CASTS);
    dropCastFallbacks(this, SpiritBindingCenser.CASTS.map((cast) => cast.spell));
  }

  override get override(): IDDBOverrideData {
    return {
      ...itemUses(this, "10", [{ period: "dawn", type: "formula", formula: "1d6" }]),
      // Protective Incense's own dawn use survives a re-import
      retainActivityUseSpent: true,
    };
  }

}
