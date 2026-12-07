import DDBEnricherData from "../data/DDBEnricherData";
import { castFallbacks, dropCastFallbacks, itemCastSpellName, setItemCastSpellSlot } from "./_ItemActivities";

/**
 * Abjurer's Gilder (The Griffon's Saddlebag: Book One, attunement by a wizard): shield is always
 * prepared from your spellbook (by hand), and when an attack roll hits you or magic missile targets
 * you, a special reaction, separate from your normal one but not on the same turn, casts it (DDB's
 * cast, spending your own slot), once until the start of your next turn. DDB's utility stays.
 */
export default class AbjurersGilder extends DDBEnricherData {

  static SPELL = "Shield";

  static CONDITION = "You are hit by an attack roll or targeted by magic missile: a special Reaction, before or after your normal one but not on the same turn, once until the start of your next turn";

  // fallbacks for DDB's casts, dropped in cleanup when the spell links; like the cast, it spends one of
  // your own level 1 slots
  get castFallbackActivities(): IDDBAdditionalActivity[] {
    return castFallbacks([{ spell: AbjurersGilder.SPELL, activationType: "reaction", condition: AbjurersGilder.CONDITION }])
      .map((fallback) => {
        foundry.utils.setProperty(fallback, "overrides.additionalConsumptionTargets", [
          { type: "spellSlots", target: "1", value: "1", scaling: { mode: "", formula: "" } },
        ]);
        return fallback;
      });
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return this.castFallbackActivities;
  }

  override async cleanup(): Promise<void> {
    setItemCastSpellSlot(this.data, { [AbjurersGilder.SPELL]: 1 });
    for (const activity of Object.values(this.data.system?.activities ?? {}) as I5eActivity[]) {
      if (activity.type !== "cast" || itemCastSpellName(activity) !== AbjurersGilder.SPELL) continue;
      // your own prepared spell: its components apply, as a cast the importer builds ignores them
      foundry.utils.setProperty(activity, "spell.properties", []);
      foundry.utils.setProperty(activity, "activation", {
        type: "reaction",
        value: 1,
        condition: AbjurersGilder.CONDITION,
        override: true,
      });
    }
    dropCastFallbacks(this, [AbjurersGilder.SPELL]);
  }

}
