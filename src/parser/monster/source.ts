import { DICTIONARY } from "../../config/_module";
import DDBMonster from "../DDBMonster";
import { resolveMonsterSource } from "./resolveSource";

export { resolveMonsterSource };

DDBMonster.prototype._generateSource = function _generateSource(this: DDBMonster) {

  const { source, is2014 } = resolveMonsterSource(this.source);

  this.npc.system.source = source;
  foundry.utils.setProperty(this.npc, "flags.ddbimporter.sourceId", source.id);
  foundry.utils.setProperty(this.npc, "flags.ddbimporter.sourceCategory", source.sourceCategoryId);

  this.legacy = CONFIG.DDB.sources.some((ds) =>
    DICTIONARY.sourceCategories.legacy.includes(ds.sourceCategoryId),
  );
  this.is2014 = is2014;
  this.is2024 = !this.is2014;

  this.npc.system.source.rules = this.is2014 ? "2014" : "2024";

  this.use2024Spells = this.use2024Spells ?? this.is2024;
  const spells2014 = DICTIONARY.source.spellDescriptions2014.includes(source.id);
  const spells2024 = DICTIONARY.source.spellDescriptions2024.includes(source.id);
  const localSpellProcessing = spells2014
    ? false
    : spells2024
      ? true
      : this.is2024;
  this.useCastActivity = this.useCastActivity ?? localSpellProcessing;
};
