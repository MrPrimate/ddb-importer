import SealOfDrakkenheim from "./_SealOfDrakkenheim";
import { dropOwnUseCastFallbacks, finishOwnUseCasts, ownUseCastFallbacks, ownUseCasts } from "./_ItemActivities";

/**
 * Saint Vitruvio's Phylactery, a Seal of Drakkenheim and a Relic of Saint Vitruvio (Dungeons of
 * Drakkenheim): an action casts bless, death ward, greater restoration, prayer of healing (not its
 * usual 10 minutes) or revivify, each once per dawn, with your spellcasting ability and DC.
 * Crown Authority's rebuke comes from the Seal base; the relics' heal for a bearer of three is
 * left to the description.
 */
export default class SaintVitruviosPhylactery extends SealOfDrakkenheim {

  // the relics' heal for a bearer of three is left to the description
  override get noDescriptionSpells(): boolean {
    return true;
  }

  static CASTS = ["Bless", "Death Ward", "Greater Restoration", "Prayer of Healing", "Revivify"]
    .map((spell) => ({ spell, activation: { type: "action" as const, value: 1, condition: "" } }));

  override get sealActivities(): IDDBAdditionalActivity[] {
    return [...ownUseCastFallbacks(SaintVitruviosPhylactery.CASTS), ...ownUseCasts(this, SaintVitruviosPhylactery.CASTS)];
  }

  override async cleanup(): Promise<void> {
    finishOwnUseCasts(this, SaintVitruviosPhylactery.CASTS);
    dropOwnUseCastFallbacks(this, SaintVitruviosPhylactery.CASTS);
  }

  override get override(): IDDBOverrideData {
    return { retainActivityUseSpent: true };
  }

}
