// Leaf module: no DDBMonster import, so the monster factory can classify fetched monsters without
// loading source.ts, whose prototype patch needs DDBMonster fully evaluated first.
import { DICTIONARY } from "../../config/_module";
import DDBSources from "../../lib/DDBSources";

/**
 * The book and ruleset of a DDB monster, from its source ids alone. Used while parsing, and by
 * lookups that need to file another monster's art under the book and rules its own munch would.
 */
export function resolveMonsterSource(
  monsterSource: Pick<IDDBMonsterSourceData, "sourceId" | "sources" | "sourcePageNumber">
    & Partial<Pick<IDDBMonsterSourceData, "isHomebrew" | "isLegacy">>,
) {
  let ddbSource = CONFIG.DDB.sources.find((cnf) => cnf.id == monsterSource.sourceId);
  const ddbSources = (monsterSource.sources ?? []).filter((s) => s.sourceType === 1);
  if (monsterSource.sources && ddbSources.length > 1) {
    const highestSource = ddbSources.reduce((prev, current) => {
      return prev.sourceId > current.sourceId ? prev : current;
    });
    ddbSource = CONFIG.DDB.sources.find((cnf) => cnf.id == highestSource.sourceId);
  }

  const source = {
    book: ddbSource ? ddbSource.name : "Homebrew",
    page: monsterSource.sourcePageNumber ?? "",
    custom: "",
    license: "",
    id: ddbSource ? ddbSource.id : 9999999,
    sourceCategoryId: ddbSource ? ddbSource.sourceCategoryId : 9999999,
  };

  DDBSources.tweakSourceData(source);

  const force2014 = DICTIONARY.source.is2014.includes(source.id);
  const force2024 = DICTIONARY.source.is2024.includes(source.id);
  // homebrew with no DDB book resolves to the 9999999 placeholder, which the dictionary files as 2014
  const homebrewIs2014 = ddbSource
    ? null
    : DDBSources.homebrewIs2014({ isHomebrew: monsterSource.isHomebrew, isLegacy: monsterSource.isLegacy });
  const is2014 = homebrewIs2014 ?? (force2014
    ? true
    : force2024
      ? false
      : Number.isInteger(source.id) && source.id < 145);

  return { source, is2014 };
}
