import DDBEnricherData from "../data/DDBEnricherData";
import { castFallbacks, dropCastFallbacks, itemCast, setItemCastDetails, setItemCastUses, shippedItemSpellNames } from "./_ItemActivities";

/**
 * Crystal Ball of Ominous Portent (Arcana Unleashed: Deadfall, and the "(DMAU)" play-along reprint):
 * Hex and Scrying (save DC 17) at will while touching the orb, which DDB ships no item spells for,
 * with "Cast <Spell>" utilities when a spell is missing from the compendium. Ominous Portent (turn
 * a creature's successful D20 Test into a 1) is a Reaction once per dawn on its own use: DDB ships no
 * limited use for the orb, so only a munch would read the item's dawn use from the text.
 */
export default class CrystalBallOfOminousPortent extends DDBEnricherData {

  static CASTS = [
    // Hex has no save, so its fallback names no DC
    { spell: "Hex", activationType: "bonus" as const },
    { spell: "Scrying", dc: 17, activationType: "minute" as const, activationValue: 10 },
  ];

  override get activity(): IDDBActivityData {
    return {
      name: "Ominous Portent",
      activationType: "reaction",
      activationCondition: "When a creature you can see within 60 feet succeeds on a D20 Test: the roll becomes a 1",
      noConsumeTargets: true,
      addActivityConsume: true,
      data: {
        uses: { spent: 0, max: "1", recovery: [{ period: "dawn", type: "recoverAll", formula: "" }] },
        duration: { value: "", units: "inst", special: "", override: true },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const shipped = shippedItemSpellNames(this);
    return [
      ...castFallbacks(CrystalBallOfOminousPortent.CASTS.map((cast) => ({ ...cast, condition: "While touching the orb" }))),
      ...CrystalBallOfOminousPortent.CASTS
        .filter((cast) => !shipped.includes(cast.spell))
        .map((cast) => itemCast(cast.spell, cast.dc ? { dc: cast.dc } : {})),
    ];
  }

  override async cleanup(): Promise<void> {
    dropCastFallbacks(this, CrystalBallOfOminousPortent.CASTS.map((cast) => cast.spell));
    // a cast DDB ships carries no save DC
    setItemCastUses(this.data, { unlimited: CrystalBallOfOminousPortent.CASTS.map((cast) => cast.spell) });
    setItemCastDetails(this.data, Object.fromEntries(CrystalBallOfOminousPortent.CASTS
      .filter((cast) => cast.dc)
      .map((cast) => [cast.spell, { dc: cast.dc }])));
    // the munch reads a dawn use for the item from the text, which nothing spends now
    (this.data.system as { uses?: Partial<I5eSystemLimitedUses> }).uses = { spent: 0, max: "", recovery: [] };
  }

  override get override(): IDDBOverrideData {
    return {
      // Ominous Portent's own dawn use survives a re-import
      retainActivityUseSpent: true,
    };
  }

}
