import DDBEnricherData from "../data/DDBEnricherData";
import { setItemCastCharges } from "./_ItemActivities";

/**
 * Guild Signet (Guildmasters' Guide to Ravnica): a ring with 3 charges (1d3 back at dawn) that
 * casts its guild's spell for 1 charge at save DC 13. The cast, DDB's item spell or the one read
 * from the description, replaces the description utility. The family root lists every guild's
 * spell, so it reads none from its description and keeps its parse.
 */
export default class GuildSignet extends DDBEnricherData {

  static SPELLS: Record<string, string> = {
    Azorius: "Ensnaring Strike",
    Boros: "Heroism",
    Dimir: "Disguise Self",
    Golgari: "Entangle",
    Gruul: "Compelled Duel",
    Izzet: "Chaos Bolt",
    Orzhov: "Command",
    Rakdos: "Hellish Rebuke",
    Selesnya: "Charm Person",
    Simic: "Expeditious Retreat",
  };

  get spell(): string | null {
    const guild = (this.ddbParser?.originalName ?? this.data.name ?? "").split(" ")[0];
    return GuildSignet.SPELLS[guild] ?? null;
  }

  override get noDescriptionSpells(): boolean {
    return this.spell === null;
  }

  override get stopDefaultActivity(): boolean {
    return this.spell !== null;
  }

  override async cleanup(): Promise<void> {
    const spell = this.spell;
    if (!spell) return;
    setItemCastCharges(this.data as { system?: { activities?: Record<string, I5eActivity> } }, [
      { spell, charges: 1, dc: 13 },
    ]);
  }

}
