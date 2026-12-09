import type { IDDBSourceResponse } from "../../lib/DDBSources";

export {};

global {
  type TGrantedSpellTypeOrigins = "class" | "feat" | "race" | "background";

  // resolved source triple built by SpellListFactory.#buildSources from CONFIG.DDB.sources
  interface ISpellListSource {
    id: number;
    acronym: string;
    label: string;
  }

  // how SpellListFactory identifies a list's journal page: a subclass list carries its subclass's
  // identifier, and the identifiers earlier pages for it may hold
  interface ISpellListPageIdentity {
    identifier?: string;
    earlierIdentifiers?: string[];
    /** Another printing's identifiers (the other ruleset's subclass): their pages are never taken as earlier ones. */
    otherIdentifiers?: string[];
  }

  // mapped spell entry stored by DDBSpellListFactory.extractClassSpellListData
  interface IDDBSpellListEntry {
    id: number;
    name: string;
    isLegacy: boolean;
    sources: IDDBSourceResponse[];
    sourceDefinition?: IDDBSource[];
    isHomebrew?: boolean;
  }
}
