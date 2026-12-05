import DDBEnricherData from "../data/DDBEnricherData";
import { itemCast, itemCastSpellName, setItemCastDetails, setItemCastUses, shippedItemSpellNames } from "./_ItemActivities";

/**
 * Sage's Signet (The Book of Many Things), the root and its six signets (the hint): augury as an
 * action once per dawn, and the signet's two spells once each per dawn, cast with Intelligence (each
 * cast its own use). The root lists only augury; the signet is read from DDB's own name so a renamed
 * ring keeps its spells.
 */
export default class SagesSignet extends DDBEnricherData {

  // the description's table lists every animal's spells; each signet casts only its own
  override get noDescriptionSpells(): boolean {
    return true;
  }

  static AUGURY = "Augury";

  static SIGNETS: Record<string, string[]> = {
    Bear: ["Enlarge/Reduce", "Polymorph"],
    Hart: ["Aura of Vitality", "Mass Cure Wounds"],
    Lion: ["Destructive Wave", "Fireball"],
    Serpent: ["Fear", "Hex"],
    Songbird: ["Charm Person", "Hypnotic Pattern"],
    Wolf: ["Freedom of Movement", "Pass without Trace"],
  };

  get signetSpells(): string[] {
    const parser = this.ddbParser as { ddbName?: string; originalName?: string } | undefined;
    const name = parser?.ddbName ?? parser?.originalName ?? this.name;
    const signet = Object.keys(SagesSignet.SIGNETS).find((key) => name.includes(`(${key})`));
    return signet ? SagesSignet.SIGNETS[signet] : [];
  }

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const shipped = shippedItemSpellNames(this);
    return [SagesSignet.AUGURY, ...this.signetSpells]
      .filter((spell) => !shipped.includes(spell))
      .map((spell) => itemCast(spell, { perPeriod: "dawn" }));
  }

  /** Every cast, built or shipped, once per dawn; the signet's own spells use Intelligence. */
  override async cleanup(): Promise<void> {
    const all = Object.values(SagesSignet.SIGNETS).flat();
    setItemCastUses(this.data, { limited: [SagesSignet.AUGURY, ...all] });
    // the ring casts augury as an action, not the spell's minute
    setItemCastDetails(this.data, { [SagesSignet.AUGURY]: { activation: { type: "action", value: 1, condition: "While wearing the ring" } } });
    for (const activity of Object.values(this.data.system?.activities ?? {}) as I5eActivity[]) {
      if (activity.type === "cast" && all.includes(itemCastSpellName(activity))) foundry.utils.setProperty(activity, "spell.ability", "int");
    }
  }

  override get override(): IDDBOverrideData {
    return { retainActivityUseSpent: true };
  }

}
