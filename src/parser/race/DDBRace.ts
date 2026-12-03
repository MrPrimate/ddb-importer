import { DICTIONARY } from "../../config/_module";
import { utils, logger, CompendiumHelper, FileHelper, DDBCompendiumFolders, DDBItemImporter, DDBSources } from "../../lib/_module";
import AdvancementHelper from "../advancements/AdvancementHelper";
import AdvancementOrigin from "../advancements/AdvancementOrigin";
import FeatureAdvancements from "../advancements/FeatureAdvancements";
import CharacterFeatureFactory from "../features/CharacterFeatureFactory";
import type DDBCharacter from "../DDBCharacter";
import { DDBModifiers, DDBReferenceLinker, DDBDataUtils, DDBTemplateStrings, SpeciesLineage, SystemHelpers } from "../lib/_module";

type TIndexEntry = CompendiumCollection.IndexEntry<CompendiumCollection.DocumentName>;

// type TRaceChoiceDocumentTypes = I5eFeatItem | I5eWeaponItem;

type TRaceCompendiumTypes = "traits";

const TRAIT_FIELDS = [
  "name",
  "flags.ddbimporter",
];

const FEAT_FIELDS = [
  "name",
  "flags.ddbimporter.id",
  // "flags.ddbimporter",
  "flags.ddbimporter.is2014",
  "flags.ddbimporter.is2024",
  "flags.ddbimporter.featureMeta",
  "flags.ddbimporter.subType",
  "system.type.subtype",
  "system.prerequisites.level",
];

interface ITraitIndexEntry extends TIndexEntry {
  flags: {
    ddbimporter: IDDBImporterItemFlags;
  };
}

interface IFeatIndexEntry extends TIndexEntry {
  flags: {
    ddbimporter: {
      id: number;
      is2014: boolean;
      is2024: boolean;
      featureMeta: Record<string, unknown>;
      subType: string;
    };
  };
  system: {
    type: {
      subtype: string;

    };
    prerequisites: {
      level: number;
    };
  };
}

type TRaceIndexEntries = ITraitIndexEntry | IFeatIndexEntry;

export default class DDBRace {

  // Properties set in constructor
  ddbCharacter: DDBCharacter;
  ddbData: IDDBData;
  isMuncher: boolean;
  race: IDDBRace;
  is2014: boolean;
  is2024: boolean;
  version: string;
  isLegacy: boolean;
  type: string;
  _compendiumLabel: string;
  fullName: string;
  baseRaceName: string;
  // the DDB race base name, e.g. "Elf" for "High Elf"
  get baseName(): string {
    return this.race.baseName;
  }

  groupName: string;
  isSubRace: boolean;
  legacy: boolean;
  advancementHelper: AdvancementHelper;
  name: string;
  // assigned by _generateDataStub() in the constructor before any read
  data!: I5eRaceItem;
  compendiumRacialTraits: TIndexEntry[];
  pendingSpeciesDocument: I5eRaceItem | null = null;
  abilityAdvancement = AdvancementHelper.createAdvancement(game.dnd5e.documents.advancement.AbilityScoreImprovementAdvancement);
  /**
   * Always false. Earlier releases imported each 2024 Elf, Gnome and Tiefling lineage as a species of
   * its own ("Elf (Drow)") and flagged those species and their traits' documents isLineage; the flag
   * stays in the match flags so those documents are never matched, and SpeciesLineageMigration finds
   * them by it.
   */
  readonly isLineage = false;
  spellLinks: IDDBSpellLink[] = [];
  featLink: {
    advancementId: string | null;
    name: string | null;
    uuid: string | null;
  } = {
    advancementId: null,
    name: null,
    uuid: null,
  };

  choiceMap = new Map<string, TRaceIndexEntries[]>();
  configChoices: Record<string, TI5eAdvItemChoiceConfigChoices> = {};
  traitAdvancements: I5eAdvancement[] = [];
  traitAdvancementUuids = new Set();
  /**
   * Advancements built from a racial trait that live on the trait's own item rather than on the
   * species, as the dnd5e species content places them (Keen Senses, Skillful, Versatile). Keyed
   * by the DDB id of the trait.
   */
  ownedTraitAdvancements = new Map<number, { trait: IDDBRacialTraitDefinition; advancements: I5eAdvancement[] }>();
  /** The species' ItemChoice advancements between a trait's own options, keyed by the trait name. */
  speciesTraitChoices = new Map<string, { trait: IDDBRacialTraitDefinition; advancementId: string }>();
  /** Item grants written onto ancestry option documents (SPECIES_ANCESTRY_GRANTS). */
  ancestryGrantPatches: IDDBFeatureAdvancementPatch[] = [];
  /**
   * Advancements built from a trait but kept on the species (onSpecies), keyed by the DDB id of the
   * trait. Earlier versions wrote them onto the trait's compendium document under the same ids, so
   * they are deleted from there.
   */
  speciesHeldTraitAdvancements = new Map<number, { trait: IDDBRacialTraitDefinition; ids: string[] }>();
  _indexFilter: Record<string, { fields?: string[] }> = {
    traits: {
      fields: TRAIT_FIELDS,
    },
    feats: {
      fields: FEAT_FIELDS,
    },
  };

  _advancementMatches: Record<TRaceCompendiumTypes, Record<string, Record<string, string>>> = {
    traits: {},
  };
  _compendiums: Record<string, CompendiumCollection<any> | undefined> = {
    traits: CompendiumHelper.getCompendiumType("traits", false),
    feats: CompendiumHelper.getCompendiumType("feats", false),
  };

  static SPECIES_HANDLER_OPTIONS = {
    matchFlags: ["baseRaceId", "fullRaceName", "groupName", "isLineage", "is2014", "isLegacy"],
    useCompendiumFolders: true,
    deleteBeforeUpdate: false,
    indexFilter: {
      fields: [
        "name",
        "flags.ddbimporter",
      ],
    },
    recursive: false,
  };

  static SPECIAL_ADVANCEMENTS = {};

  static EXCLUDED_FEATURE_ADVANCEMENTS: string[] = [
    // "Age",
    // "Alignment",
  ];

  static EXCLUDED_FEATURE_ADVANCEMENTS_2014: string[] = [];

  static FORCE_ADVANCEMENT_REPLACE: string[] = [];
  static FORCE_TRAIT_SPELL_ADVANCEMENT_ON_RACE = DICTIONARY.parsing.forceTraitSpellAdvancementOnRace;

  static FORCE_TRAIT_GRANT: string[] = [
    // "Infernal Legacy",
    // "Fiendish Legacy",
    // "Elven Lineage",
    // "Gnomish Lineage",
  ];

  /**
   * Strict flag equality, except that a numeric id also matches its string form: choice option ids
   * were written to compendium documents as strings by earlier 7.x releases.
   */
  static flagValueMatches(flagValue: unknown, value: unknown): boolean {
    return flagValue === value || (typeof value === "number" && flagValue === String(value));
  }

  static getGroupName(ids: number[], baseRaceName: string) {
    const ddbGroup = CONFIG.DDB.raceGroups.find((r) => ids.includes(r.id));
    if (ddbGroup) {
      return ddbGroup.name;
    }
    const lowercaseName = baseRaceName.toLowerCase().trim();
    if ((lowercaseName.includes("elf") && !lowercaseName.includes("half")) || ["eladrin"].includes(lowercaseName)) {
      return "Elf";
    }
    if (["githzerai", "githyanki"].includes(lowercaseName)) return "Gith";
    if (lowercaseName.includes("genasi")) return "Genasi";
    if (lowercaseName.includes("gnome")) return "Gnome";
    if (lowercaseName.includes("human")) return "Human";
    if (lowercaseName.includes("yuan-ti")) return "Yuan-ti";
    return baseRaceName;
  }

  _generateDataStub() {
    this.data = {
      _id: foundry.utils.randomID(),
      name: "",
      type: "race",
      effects: [],
      system: SystemHelpers.getTemplate("race"),
      flags: {
        ddbimporter: {
          type: "race",
        },
      },
      img: undefined,
    };
  }

  // the data stub always populates flags.ddbimporter and system.description from
  // the template; these helpers re-establish that invariant for strict null checks
  // without changing runtime behaviour
  get #importerFlags(): IDDBImporterItemFlags {
    this.data.flags.ddbimporter ??= { type: "race" };
    return this.data.flags.ddbimporter;
  }

  #appendDescription(text: string) {
    const description = (this.data.system.description ??= { value: "", chat: "" });
    description.value += text;
  }

  #fixups() {
    // fixup
    if (this.race.baseName === "Harengon") {
      this.race.sizeId = 10;
    }
  }

  /**
   * The species name. A legacy species munched beside its replacement is tagged
   * with its book ("Dragonborn (PHB)"); `sourceTag: false` leaves the tag off, for the identifier,
   * which the official content keeps plain ("dragonborn").
   */
  #getFullName({ sourceTag = true }: { sourceTag?: boolean } = {}): string {
    // name is not in the IDDBRace model but some payloads carry it
    const baseName = this.race.fullName ?? (foundry.utils.getProperty(this.race, "name") as string);
    const sourceBook = this.data.system.source?.book;
    const legacyName = sourceTag && this.isMuncher && this.isLegacy && sourceBook
      ? ` (${sourceBook})`
      : "";
    return `${baseName}${legacyName}`;
  }

  constructor({ ddbCharacter, compendiumRacialTraits }: { ddbCharacter: DDBCharacter; compendiumRacialTraits: TIndexEntry[] }) {
    this.ddbCharacter = ddbCharacter;
    const source = ddbCharacter.source;
    if (!source) {
      throw new Error("DDBRace requires a parsed DDB character source");
    }
    this.ddbData = source.ddb;
    this.isMuncher = ddbCharacter.isMuncher ?? false;
    this.race = source.ddb.character.race;
    this.is2014 = DDBSources.homebrewIs2014(this.race) ?? this.race.sources.every((s) => DDBSources.is2014Source(s));
    this.is2024 = !this.is2014;
    this.version = this.is2014 ? "2014" : "2024";

    this.isLegacy = this.race.isLegacy;
    this.#fixups();
    this.compendiumRacialTraits = compendiumRacialTraits;
    this._generateDataStub();
    const localSource = DDBSources.parseSource(this.race);
    this.data.system.source = localSource;
    foundry.utils.setProperty(this.data, "flags.ddbimporter.sourceId", localSource.id);
    foundry.utils.setProperty(this.data, "flags.ddbimporter.sourceCategory", localSource.sourceCategoryId);

    this.type = "humanoid";
    this._compendiumLabel = CompendiumHelper.getCompendiumLabel("traits");

    this.fullName = this.#getFullName();
    this.data.name = utils.nameString(this.fullName);
    this.name = this.fullName;
    this.data.system.identifier = utils.referenceNameString(this.#getFullName({ sourceTag: false }).toLowerCase());
    this.#appendDescription(`${this.race.description}\n\n`);

    this.baseRaceName = this.race.baseRaceName;
    this.groupName = DDBRace.getGroupName(this.race.groupIds, this.baseRaceName);
    this.isSubRace = this.race.isSubRace || this.groupName !== this.fullName;

    this.legacy = this.race.isLegacy;

    const importerFlags: IDDBImporterItemFlags = {
      type: "race",
      entityRaceId: this.race.entityRaceId,
      entityRaceTypeId: this.race.entityRaceTypeId,
      version: CONFIG.DDBI.version,
      sourceId: this.race.sources.length > 0 ? this.race.sources[0].sourceId : -1, // is homebrew
      baseName: this.race.baseName,
      baseRaceId: this.race.baseRaceId,
      baseRaceName: this.race.baseRaceName,
      fullName: this.fullName,
      fullRaceName: this.fullName,
      subRaceShortName: this.race.subRaceShortName,
      isHomebrew: this.race.isHomebrew,
      isLegacy: this.race.isLegacy,
      legacy: this.legacy,
      is2014: this.is2014,
      is2024: !this.is2014,
      isSubRace: this.isSubRace,
      moreDetailsUrl: this.race.moreDetailsUrl,
      featIds: this.race.featIds,
      groupIds: this.race.groupIds,
      groupName: this.groupName,
      isLineage: this.isLineage,
    };
    this.data.flags.ddbimporter = importerFlags;

    if (this.race.moreDetailsUrl) {
      importerFlags.moreDetailsUrl = this.race.moreDetailsUrl;
    }

    // if (this.race.isSubRace && this.race.baseRaceName)
    //   this.data.system.requirements = this.race.baseRaceName;

    this.#addWeightSpeeds();
    this.#addSizeAdvancement();

    this.advancementHelper = new AdvancementHelper({
      ddbData: this.ddbData,
      type: "race",
      isMuncher: this.isMuncher,
    });

  }

  /**
   * Whether the trait is imported as an item of its own. Pseudo traits ("Languages", "Skills") and
   * hidden ones are folded into the species, so their advancements stay on the species.
   */
  #traitIsItem(trait: IDDBRacialTraitDefinition): boolean {
    return CharacterFeatureFactory.includedFeatureNameCheck(trait.name) && !trait.hideInSheet;
  }

  /**
   * Record an advancement built from a racial trait: on the trait's item when it has one, else on
   * the species. Trait advancement ids are derived from the species, trait and advancement shape,
   * so a re-import writes the same ids over the previous ones.
   *
   * onSpecies keeps the advancement on the species: the choice between a trait's own options
   * (the 2014 Draconic Ancestry, Breath Weapon) has to be offered there, because the options are
   * imported in place of the trait and there is no trait item to carry it. A lineage choice trait
   * (SpeciesLineage) keeps its item and offers the choice itself.
   */
  _addTraitAdvancement(trait: IDDBRacialTraitDefinition, advancement: I5eAdvancement, { onSpecies = false } = {}) {
    if (onSpecies) {
      FeatureAdvancements.hold([], advancement, [this.race.entityRaceId, trait.id]);
      this._addAdvancement(advancement);
      if (advancement._id) {
        const held = this.speciesHeldTraitAdvancements.get(trait.id) ?? { trait, ids: [] };
        held.ids.push(advancement._id);
        this.speciesHeldTraitAdvancements.set(trait.id, held);
      }
      if (advancement.type === "ItemChoice" && advancement._id) {
        this.speciesTraitChoices.set(trait.name, { trait, advancementId: advancement._id });
      }
      return;
    }
    if (!this.#traitIsItem(trait)) {
      this._addAdvancement(advancement);
      return;
    }
    let entry = this.ownedTraitAdvancements.get(trait.id);
    if (!entry) {
      entry = { trait, advancements: [] };
      this.ownedTraitAdvancements.set(trait.id, entry);
    }
    FeatureAdvancements.hold(entry.advancements, advancement, [this.race.entityRaceId, trait.id]);
  }

  /**
   * Put the advancements built from each trait onto the character's trait documents, replacing
   * earlier copies by id. A trait the character does not have gets nothing. The trait's own
   * document is preferred: a trait kept whole (Skillful, whose options are only skill picks) or a
   * single pick merged into it (Draconic Resistance) carries the trait's name. A character whose
   * trait is only imported as the picked option ("Acid Resistance: Acid") gets them on that option.
   */
  attachTraitAdvancements(documents: TAdvancementHolderDocument[]) {
    for (const entry of this.ownedTraitAdvancements.values()) {
      const candidates = documents.filter((d) =>
        d.flags?.ddbimporter?.id === entry.trait.id
        && d.flags.ddbimporter?.type === "race"
        && !foundry.utils.getProperty(d, "flags.ddbimporter.isChoice")
        && "advancement" in d.system,
      );
      const doc = candidates.find((d) => !DDBRace.isTraitOption(d.flags?.ddbimporter)
        || utils.nameString(d.name) === utils.nameString(entry.trait.name))
        ?? candidates[0];
      if (!doc) {
        logger.debug(`No ${entry.trait.name} trait for its ${entry.advancements.length} species advancements`, { entry });
        continue;
      }
      FeatureAdvancements.merge(doc, entry.advancements);
    }
  }

  /**
   * The text an advancement built from a trait shows: DDB's snippet with its template tokens
   * resolved ("{{proficiency#unsigned}} times" becomes a roll on @prof), else the description.
   */
  #traitHint(trait: IDDBRacialTraitDefinition): string {
    const text = trait.snippet ?? trait.description ?? "";
    if (text === "") return "";
    return DDBTemplateStrings.parseSnippet({
      ddbData: this.ddbData,
      rawCharacter: this.ddbCharacter.raw?.character,
      text,
      feature: trait,
    });
  }

  /**
   * The groupName a racial trait's documents carry. Species of one group share their traits'
   * documents (they match on id and group), except the ancestry traits of a perSpecies
   * SPECIES_ANCESTRY_GRANTS rule: there a subrace (Ravenite Dragonborn) keeps its own copies under
   * its own DDB name, because its ancestry options grant other things than the base race's. The base
   * race keeps the group's documents.
   */
  traitGroupName(traitName: string): string {
    if (!this.race.isSubRace || !this.race.fullName) return this.groupName;
    const rules = this.is2014 ? "2014" : "2024";
    const perSpecies = DICTIONARY.parsing.speciesAncestryGrants
      .some((rule) => rule.perSpecies && rule.ancestry === traitName && (!rule.rules || rule.rules === rules));
    return perSpecies ? this.race.fullName : this.groupName;
  }

  /** Of a trait's documents, this species' own copies when it has any (traitGroupName), else all. */
  #ownTraitDocuments<T extends TIndexEntry>(entries: T[], traitName: string): T[] {
    const groupName = this.traitGroupName(traitName);
    const own = entries.filter((entry) => foundry.utils.getProperty(entry, "flags.ddbimporter.groupName") === groupName);
    return own.length > 0 ? own : entries;
  }

  /**
   * What identifies an ancestry option: the colour, gem or name after its trait name ("Draconic
   * Ancestry: Black Dragon", "Chromatic Ancestry (Black)", "Metallic Ancestry: Brass Metallic
   * Ancestry", "Floral Legacy: Beauty"), and the damage type that gives where it is a dragon's.
   * DDB often repeats the trait name in the label, so the words of `traitName` (else the option's
   * lead-in before ":" or "(") are dropped from it as well as the generic ones, which keeps a new
   * ancestry ("Gem Ancestry: Amethyst Gem Ancestry") down to its own key. Keys are matched
   * literally by `ancestryOptionMatches`, so punctuation in a label cannot break the pattern.
   */
  static ancestryOptionKeys(name: string, traitName = ""): string[] {
    const label = name.match(/\(([^()]+)\)\s*$/)?.[1] ?? name.split(/:\s+/).pop() ?? name;
    // without a trait name, the option's own lead-in ("Metallic Ancestry" of "Metallic Ancestry: Brass") stands in
    const prefix = traitName || (name.match(/^(.+?)\s*(?::\s+|\()/)?.[1] ?? "");
    const traitWords = prefix.toLowerCase().split(/\s+/).filter((word) => word.length > 0);
    const words = label.toLowerCase().split(/\s+/)
      .filter((word) => word.length > 0
        && !DDBRace.ANCESTRY_LABEL_WORDS.includes(word)
        && !traitWords.includes(word));
    const key = words.join(" ");
    if (key === "") return [];
    const damageType = DICTIONARY.parsing.dragonAncestryDamageTypes[key];
    return damageType ? [key, damageType] : [key];
  }

  /**
   * Words an ancestry option label carries that never tell the options apart ("ancestor" is in the
   * book names of the 2024 lineage documents, "Black Dragon Ancestor").
   */
  static ANCESTRY_LABEL_WORDS = ["ancestry", "ancestor", "legacy", "dragon"];

  /** Whether an option name contains one of the keys as whole words (keys are matched literally). */
  static ancestryOptionMatches(keys: string[], name: string): boolean {
    // lookarounds rather than \b, which fails next to a key that starts or ends in punctuation
    return keys.some((key) => new RegExp(`(?<!\\w)${utils.escapeRegExp(key)}(?!\\w)`, "i").test(name));
  }

  /**
   * Where the ancestry pick decides other traits' options (SPECIES_ANCESTRY_GRANTS), each ancestry
   * option grants its matching option of those traits and the species stops offering them as
   * choices of their own. A trait is left as a choice unless every ancestry option matches exactly
   * one of its options.
   */
  #generateAncestryGrants() {
    const rules = this.is2014 ? "2014" : "2024";
    const index = this._compendiums.traits?.index;
    const advancementRecord = this.data.system.advancement;
    if (!index || !advancementRecord) return;
    const poolEntries = (advancement: I5eAdvancementItemChoice | undefined) => {
      return (advancement?.configuration.pool ?? [])
        .map((entry) => index.find((i: TIndexEntry) => i.uuid === entry.uuid) as TIndexEntry | undefined)
        .filter((entry): entry is TIndexEntry => Boolean(entry?.uuid && entry.name));
    };

    for (const rule of DICTIONARY.parsing.speciesAncestryGrants) {
      if (rule.rules && rule.rules !== rules) continue;
      const ancestry = this.#ancestryChoice(rule.ancestry);
      if (!ancestry) continue;
      const ancestryOptions = poolEntries(ancestry.advancement);
      if (ancestryOptions.length === 0) continue;
      const grants = new Map<string, I5eAdvancement[]>();

      for (const grantName of rule.grants) {
        const granted = this.speciesTraitChoices.get(grantName);
        if (!granted) continue;
        const grantedOptions = poolEntries(advancementRecord[granted.advancementId] as I5eAdvancementItemChoice | undefined);
        const matches = ancestryOptions.map((option) => {
          const keys = DDBRace.ancestryOptionKeys(option.name as string, rule.ancestry);
          return grantedOptions.filter((candidate) => DDBRace.ancestryOptionMatches(keys, candidate.name as string));
        });
        if (matches.some((match) => match.length !== 1)) {
          logger.warn(`Unable to match every ${rule.ancestry} option to one ${grantName} option, leaving it a choice`, {
            ancestryOptions, grantedOptions, matches,
          });
          continue;
        }
        // Chromatic Warding's level 5 is only in its text, so its choice was keyed at 0
        const grantedAdvancement = advancementRecord[granted.advancementId] as I5eAdvancementItemChoice;
        const choiceLevels = Object.keys(grantedAdvancement.configuration.choices ?? {}).map(Number)
          .filter((choiceLevel) => Number.isFinite(choiceLevel));
        const level = DICTIONARY.parsing.traitRequiredLevels[granted.trait.name]
          ?? (choiceLevels.length > 0 ? Math.min(...choiceLevels) : 0);
        ancestryOptions.forEach((option, i) => {
          const advancement = AdvancementHelper.createAdvancement(game.dnd5e.documents.advancement.ItemGrantAdvancement);
          const update: I5eAdvancementItemGrant = {
            configuration: {
              items: [{ uuid: matches[i][0].uuid as string, optional: false }],
            },
            value: {},
            level,
            name: utils.nameString(grantName),
            icon: "",
            classRestriction: "",
          };
          advancement.updateSource(update as unknown as Parameters<typeof advancement.updateSource>[0]);
          const held = grants.get(option.uuid as string) ?? [];
          // ids follow the traits, not the species: species sharing an ancestry write the same grant
          FeatureAdvancements.hold(held, advancement.toObject() as I5eAdvancement, [ancestry.trait.id, granted.trait.id]);
          grants.set(option.uuid as string, held);
        });
        delete advancementRecord[granted.advancementId];
        this.speciesTraitChoices.delete(grantName);
      }

      for (const [uuid, advancements] of grants) {
        this.ancestryGrantPatches.push({
          uuid,
          advancements: FeatureAdvancements.withoutValues(advancements),
          owner: `species-ancestry:${ancestry.trait.id}`,
        });
      }
    }
  }

  /**
   * The ItemChoice between an ancestry trait's options: on the species, or on the trait's own item
   * where the trait is a lineage choice trait (SpeciesLineage; the 2024 Draconic Ancestry).
   */
  #ancestryChoice(traitName: string): { trait: IDDBRacialTraitDefinition; advancement: I5eAdvancementItemChoice } | null {
    const onSpecies = this.speciesTraitChoices.get(traitName);
    if (onSpecies) {
      const advancement = this.data.system.advancement?.[onSpecies.advancementId] as I5eAdvancementItemChoice | undefined;
      return advancement ? { trait: onSpecies.trait, advancement } : null;
    }
    if (!SpeciesLineage.isChoiceTrait(traitName, this)) return null;
    for (const entry of this.ownedTraitAdvancements.values()) {
      if (utils.nameString(entry.trait.name) !== utils.nameString(traitName)) continue;
      const advancement = entry.advancements.find((held) => held.type === "ItemChoice");
      if (advancement) return { trait: entry.trait, advancement: advancement as unknown as I5eAdvancementItemChoice };
    }
    return null;
  }

  /** The owner tag of the advancements this species writes onto its traits' compendium documents. */
  get traitAdvancementOwner(): string {
    return `species:${this.race.entityRaceId}`;
  }

  /**
   * The trait advancements to write onto the compendium copies of the species' traits, without
   * values. Each patch carries the species as owner, so advancements the species wrote there
   * before and no longer builds are removed, and the ids of advancements now kept on the species
   * are removed from the trait.
   */
  traitAdvancementPatches(): IDDBFeatureAdvancementPatch[] {
    const patches: IDDBFeatureAdvancementPatch[] = [];
    const owner = this.traitAdvancementOwner;
    for (const entry of this.ownedTraitAdvancements.values()) {
      const match = this.#getTraitCompendiumMatch(entry.trait);
      if (!match?.uuid) continue;
      patches.push({ uuid: match.uuid, advancements: FeatureAdvancements.withoutValues(entry.advancements), owner });
    }
    for (const entry of this.speciesHeldTraitAdvancements.values()) {
      const match = this.#getTraitCompendiumMatch(entry.trait);
      if (!match?.uuid) continue;
      patches.push({ uuid: match.uuid, advancements: [], owner, remove: entry.ids });
    }
    return patches.concat(this.ancestryGrantPatches);
  }

  _addAdvancement(advancements: I5eAdvancement | I5eAdvancement[]) {
    if (!Array.isArray(advancements)) advancements = [advancements];
    const advancementRecord = (this.data.system.advancement ??= {});
    for (const advancement of advancements) {
      if (!advancement._id) advancement._id = foundry.utils.randomID();
      advancementRecord[advancement._id] = advancement;
    }
  }

  #getCompendiumIxesByFlags<T extends TRaceIndexEntries>(compendiums: string[], flags: Record<string, unknown>, findAll = false): T | T[] | null {
    for (const compendium of compendiums) {
      if (!this._compendiums[compendium]) {
        continue;
      }
      logger.verbose(`Searching for trait with flags in ${compendium}:`, flags);

      const filterFunction = ((i: object) => {
        return Object.entries(flags).every(([key, value]) => {
          return DDBRace.flagValueMatches(foundry.utils.getProperty(i, `flags.ddbimporter.${key}`), value);
        });
      });
      const match = findAll
        ? this._compendiums[compendium].index.filter(filterFunction) as T[]
        : this._compendiums[compendium].index.find(filterFunction) as T | undefined;
      if (match) return match;
    }
    return null;
  }

  getCompendiumIxByFlags<T extends TRaceIndexEntries>(compendiums: string[], flags: Record<string, unknown>): T | null {
    const match = this.#getCompendiumIxesByFlags<T>(compendiums, flags, false);
    if (match) return match as T;
    return null;
  }

  getCompendiumIxByFlagsAll<T extends TRaceIndexEntries>(compendiums: string[], flags: Record<string, unknown>): T[] {
    const match = this.#getCompendiumIxesByFlags<T>(compendiums, flags, true);
    if (match) return match as T[];
    return [];
  }


  async _buildCompendiumIndex(type: string, indexFilter = {}) {
    if (Object.keys(indexFilter).length > 0) this._indexFilter[type] = indexFilter;
    if (!this._compendiums[type]) return;
    await this._compendiums[type].getIndex(this._indexFilter[type]);
  }


  async _generateRaceImage(): Promise<string> {
    let avatarUrl;
    let largeAvatarUrl;
    let portraitAvatarUrl;

    const targetDirectory = utils.getSetting<string>("other-image-upload-directory").replace(/^\/|\/$/g, "");
    const useDeepPaths = utils.getSetting<boolean>("use-deep-file-paths");

    const rules = this.data.system.source?.rules ?? "2024";
    const book = utils.normalizeString(this.data.system.source?.book ?? "");
    const bookRuleStub = [rules, book].join("-");

    if (this.race.portraitAvatarUrl) {
      const imageNamePrefix = useDeepPaths ? `${bookRuleStub}` : `${bookRuleStub}-race-portrait`;
      const pathPostfix = useDeepPaths ? `/race/portrait` : "";
      const downloadOptions = { type: "race-portrait", name: this.race.fullName, targetDirectory, imageNamePrefix, pathPostfix, download: true };
      portraitAvatarUrl = await FileHelper.getImagePath(this.race.portraitAvatarUrl, downloadOptions);

      this.data.img = portraitAvatarUrl;
      this.#importerFlags.portraitAvatarUrl = this.race.portraitAvatarUrl;
    }

    if (this.race.avatarUrl) {
      const imageNamePrefix = useDeepPaths ? `${bookRuleStub}` : `${bookRuleStub}-race-avatar`;
      const pathPostfix = useDeepPaths ? `/race/avatar` : "";
      const downloadOptions = { type: "race-avatar", name: this.race.fullName, targetDirectory, imageNamePrefix, pathPostfix, download: true };
      avatarUrl = await FileHelper.getImagePath(this.race.avatarUrl, downloadOptions);
      this.#importerFlags.avatarUrl = this.race.avatarUrl;
      if (!this.data.img) {
        this.data.img = avatarUrl;
      }
    }

    if (this.race.largeAvatarUrl) {
      const imageNamePrefix = useDeepPaths ? "" : "race-large";
      const pathPostfix = useDeepPaths ? `/race/large` : "";
      const downloadOptions = { type: "race-large", name: this.race.fullName, targetDirectory, imageNamePrefix, pathPostfix };
      largeAvatarUrl = await FileHelper.getImagePath(this.race.largeAvatarUrl, downloadOptions);
      this.#importerFlags.largeAvatarUrl = this.race.largeAvatarUrl;
      if (!this.data.img) {
        this.data.img = largeAvatarUrl;
      }
    }

    if (this.data.img) {
      foundry.utils.setProperty(this.data, "flags.ddbimporter.keepIcon", true);
    }

    const image = (avatarUrl) ? `<img src="${avatarUrl}">\n\n` : (largeAvatarUrl) ? `<img src="${largeAvatarUrl}">\n\n` : "";
    this.#appendDescription(image);
    return image;
  }

  #typeCheck(trait: IDDBRacialTraitDefinition) {
    if (trait.name.trim() !== "Creature Type") return;
    const typeRegex = /(?:You are|You're) an? (\S*)\./i;
    const typeMatch = trait.description.match(typeRegex);
    if (typeMatch) {
      logger.debug(`Explicit type detected: ${typeMatch[1]}`, typeMatch);
      this.type = typeMatch[1].toLowerCase();
    }
  }

  #addFeatureDescription(trait: IDDBRacialTraitDefinition) {
    // for whatever reason 2024 races still have a hidden ability score entry
    if (!this.is2014 && trait.name.startsWith("Ability Score ")) return;
    const featureMatch = this.compendiumRacialTraits?.find((match) => {
      const baseName = foundry.utils.getProperty(match, "flags.ddbimporter.baseName") as string;
      if (!baseName) return false;
      const entityRaceId = foundry.utils.getProperty(match, "flags.ddbimporter.entityRaceId") as number;
      if (!entityRaceId) return false;
      return utils.nameString(trait.name) === utils.nameString(baseName)
      && entityRaceId === trait.entityRaceId;
    });
    const title = (featureMatch) ? `<p><b>@Compendium[${this._compendiumLabel}.${featureMatch._id}]{${trait.name}}</b></p>` : `<p><b>${trait.name}</b></p>`;
    this.#appendDescription(`${title}\n${trait.description}\n\n`);
  }

  #addWeightSpeeds() {
    if (this.race.weightSpeeds?.normal) {
      this.data.system.movement = {
        speeds: {
          burrow: String(this.race.weightSpeeds.normal.burrow ?? 0),
          climb: String(this.race.weightSpeeds.normal.climb ?? 0),
          fly: String(this.race.weightSpeeds.normal.fly ?? 0),
          swim: String(this.race.weightSpeeds.normal.swim ?? 0),
          walk: String(this.race.weightSpeeds.normal.walk ?? 0),
        },
        units: "ft",
        hover: false,
      };
    }
  }

  #addSizeAdvancement() {
    const advancement = AdvancementHelper.createAdvancement(game.dnd5e.documents.advancement.SizeAdvancement);

    const ddbSizeData = CONFIG.DDB.creatureSizes.find((s) => s.id === this.race.sizeId);
    if (!ddbSizeData) {
      logger.warn(`Unable to find DDB creature size for size id ${this.race.sizeId}`);
    } else if (ddbSizeData.id === 10) {
      advancement.updateSource({ configuration: { sizes: ["med", "sm"] } });
    } else if (ddbSizeData.id !== 4) {
      const size = DICTIONARY.sizes.find((s) => s.id === this.race.sizeId);
      if (size) {
        advancement.updateSource({ configuration: { sizes: [size.value] } });
      } else {
        logger.warn(`Unable to find size mapping for size id ${this.race.sizeId}`);
      }
    }

    this._addAdvancement(advancement.toObject() as I5eAdvancement);
  }

  #flightCheck(trait: IDDBRacialTraitDefinition) {
    if (trait.name.trim() === "Flight" && foundry.utils.getProperty(this.race, "weightSpeeds.normal.fly") === 0) {
      const typeRegex = /you have a flying speed equal to your walking speed/i;
      const flightMatch = trait.description.match(typeRegex);
      const movement = this.data.system.movement;
      if (flightMatch && movement?.speeds) {
        logger.debug(`Missing flight detected: ${flightMatch[1]}`, flightMatch);
        movement.speeds.fly = movement.speeds.walk;
      }
    }
  }

  /**
   * Reads a 2014 race's "Ability Score Increase" text into an ASI advancement configuration.
   * DDB carries no structured data for these on a munched race, so the wording is parsed. Each
   * matched clause is blanked out of the text before the next pattern runs, so a choice clause
   * ("Either your Intelligence or Charisma score increases by 1") is never read again as a fixed
   * increase. Choices limited to named scores lock every other score, and "other ability score of
   * your choice" locks the fixed scores, which the dnd5e flow then enforces.
   */
  static parseAbilityScoreText(description: string): IDDBRaceAbilityScoreConfig {
    const abilities = DICTIONARY.actor.abilities;
    const abilityAlt = abilities.map((a) => a.long).join("|");
    const toAbility = (name: string) => abilities.find((a) => a.long === name.toLowerCase())?.value;
    const toNumber = (word: string) => DICTIONARY.numbers.find((n) => n.natural === word.toLowerCase())?.num;

    const result: IDDBRaceAbilityScoreConfig = { fixed: {}, points: 0, cap: 0, locked: [] };
    const addFixed = (ability: T5eAbility | undefined, value: number) => {
      if (!ability || !Number.isInteger(value)) return;
      result.fixed[ability] = (result.fixed[ability] ?? 0) + value;
    };
    const addPoints = (points: number, cap: number) => {
      result.points += points;
      result.cap = Math.max(result.cap, cap);
    };
    let lockFixed = false;
    const choiceSets: T5eAbility[][] = [];

    let text = utils.replaceHtmlSpaces(
      description
        // DDB splits words with inline tags ("incre<span class="No-Break">ases by 1.</span>")
        .replace(/<\/?(?:span|strong|em|b|i|a)\b[^>]*>/gi, "")
        .replace(/<[^>]+>/g, " ")
        .replace(/&mdash;|&ndash;/g, " - ")
        .replace(/&[lr]dquo;/g, "\"")
        .replace(/[‘’]/g, "'"),
    );
    // run a pattern over the text, blanking each match so later patterns cannot reuse it
    const consume = (regex: RegExp, fn: (match: RegExpExecArray) => void) => {
      text = text.replace(regex, (...args) => {
        fn(args.slice(0, -2) as unknown as RegExpExecArray);
        return " ";
      });
    };

    // the flexible Tasha's / Monsters of the Multiverse rule: +2/+1 or three +1s
    const flexible = /increase one (?:of those )?scores? by 2 and (?:increase )?a different (?:one|score) by 1,? or (?:you )?increase three (?:different )?scores by 1/i;
    const twoAndOne = [
      flexible,
      /choose one score to increase by 2 and a different score to increase by 1/i,
      /one ability score of your choice increases by 2,? and another ability score of your choice increases by 1/i,
    ];
    if (twoAndOne.some((regex) => regex.test(text))) {
      return { fixed: {}, points: 3, cap: 2, locked: [] };
    }

    const eachMatch = text.match(/your ability scores each increase by (\d)/i);
    if (eachMatch) {
      const value = parseInt(eachMatch[1]);
      abilities.forEach((a) => addFixed(a.value, value));
      return { ...result, cap: 2 };
    }

    // "If you are a Valenar High Elf, your Intelligence score increases by 1. If you are a Valenar
    // Wood Elf, your Wisdom score increases by 1." is a choice between the named scores
    if (text.match(/^if you are an? /i)) {
      const conditional = new RegExp(`(${abilityAlt}) score increases by (\\d)`, "gi");
      const matches = [...text.matchAll(conditional)];
      if (matches.length > 0) {
        const value = parseInt(matches[0][2]);
        addPoints(value, value);
        choiceSets.push(matches.map((m) => toAbility(m[1])).filter((a): a is T5eAbility => !!a));
        text = text.replace(conditional, " ");
      }
    }

    // a choice between named scores
    const choicePatterns = [
      new RegExp(`(?:either )?your (${abilityAlt})(?: score)? or (?:your )?(${abilityAlt})(?: score)? (?:increases|increase) by (\\d)`, "gi"),
      new RegExp(`increase either your (${abilityAlt})(?: score)? or (?:your )?(${abilityAlt})(?: score)? by (\\d)`, "gi"),
    ];
    for (const regex of choicePatterns) {
      consume(regex, (m) => {
        const value = parseInt(m[3]);
        addPoints(value, value);
        choiceSets.push([toAbility(m[1]), toAbility(m[2])].filter((a): a is T5eAbility => !!a));
      });
    }

    // "one other ability score based on your former species increases by 1"
    consume(/(\w+) other ability scores? based on [^.]*? increases? by (\d)/gi, (m) => {
      const count = toNumber(m[1]) ?? 1;
      const value = parseInt(m[2]);
      addPoints(count * value, value);
      lockFixed = true;
    });

    // "two other ability scores of your choice increase by 1", "One Ability Score of your choice
    // increases by 2", "Two different ability scores of your choice increase by 1"
    consume(/(\w+) (other |different )?ability scores? of your choice increases? by (\d)/gi, (m) => {
      const count = toNumber(m[1]);
      const value = parseInt(m[3]);
      if (!count || !Number.isInteger(value)) return;
      addPoints(count * value, value);
      if (m[2]?.trim() === "other") lockFixed = true;
    });
    // "Then, increase one ability score of your choice by 1."
    consume(/increase (\w+) (other )?ability scores? of your choice by (\d)/gi, (m) => {
      const count = toNumber(m[1]);
      const value = parseInt(m[3]);
      if (!count || !Number.isInteger(value)) return;
      addPoints(count * value, value);
      if (m[2]) lockFixed = true;
    });

    // "Your Strength, Constitution, and Charisma scores each increase by 1"
    const listRegex = new RegExp(`((?:${abilityAlt})(?:,? (?:and )?(?:${abilityAlt}))+) scores (?:each|both) increase by (\\d)`, "gi");
    consume(listRegex, (m) => {
      const value = parseInt(m[2]);
      const names = m[1].match(new RegExp(abilityAlt, "gi")) ?? [];
      names.forEach((name) => addFixed(toAbility(name), value));
    });

    // "Your Dexterity score increases by 2", "your Dexterity increases by 1", and reductions
    consume(new RegExp(`(${abilityAlt})(?: score)? (?:increases|is increased) by (\\d)`, "gi"), (m) => {
      addFixed(toAbility(m[1]), parseInt(m[2]));
    });
    consume(new RegExp(`(${abilityAlt})(?: score)? (?:decreases|is reduced|is decreased) by (\\d)`, "gi"), (m) => {
      addFixed(toAbility(m[1]), -parseInt(m[2]));
    });

    const locked = new Set<T5eAbility>();
    if (lockFixed) {
      (Object.entries(result.fixed) as [T5eAbility, number][]).filter(([, v]) => v > 0).forEach(([k]) => locked.add(k));
    }
    // a choice between named scores only makes sense as the sole free pick
    if (choiceSets.length > 0 && !lockFixed) {
      const allowed = new Set(choiceSets.flat());
      abilities.filter((a) => !allowed.has(a.value)).forEach((a) => locked.add(a.value));
    }
    result.locked = [...locked];
    if (result.cap === 0) result.cap = 2;
    return result;
  }

  #addAbilityScoreAdvancement(trait: IDDBRacialTraitDefinition) {
    if (!["Ability Score Increase", "Ability Score Increases"].includes(trait.name.trim())) return;
    const parsed = DDBRace.parseAbilityScoreText(trait.description ?? "");
    const current = this.abilityAdvancement.configuration;
    const fixed = Object.fromEntries(
      DICTIONARY.actor.abilities.map((a) => [a.value, (current.fixed as Partial<Record<T5eAbility, number>>)[a.value] ?? 0]),
    ) as Record<T5eAbility, number>;
    for (const [ability, value] of Object.entries(parsed.fixed) as [T5eAbility, number][]) {
      fixed[ability] = (fixed[ability] ?? 0) + value;
    }
    const points = (current.points ?? 0) + parsed.points;
    const locked = new Set([...(current.locked ?? []), ...parsed.locked]);
    // a trait that only grants fixed increases says nothing about the cap on free points
    if (parsed.points > 0) this.#abilityPointCap = Math.max(this.#abilityPointCap ?? 0, parsed.cap);
    const cap = this.#abilityPointCap ?? 2;
    if (parsed.points === 0 && Object.values(parsed.fixed).every((v) => v === 0)) {
      logger.warn(`Unable to parse ability score increases for ${this.name}`, { description: trait.description });
    }
    this.abilityAdvancement.updateSource({
      configuration: {
        fixed,
        points,
        cap,
        locked: [...locked],
      },
    });
  }

  #abilityPointCap: number | null = null;

  #generateAbilityAdvancement() {
    // console.warn("Ability advancement", {
    //   this: this,
    // })
    if (!this.is2014) return;
    this.race.racialTraits
      .filter((t) => ["Ability Score Increase", "Ability Score Increases"].includes(t.definition.name.trim()))
      .forEach((t) => {
        this.#addAbilityScoreAdvancement(t.definition);
      });
    this._addAdvancement(this.abilityAdvancement.toObject() as I5eAdvancement);
  }

  /**
   * A trait's race modifiers, optionally with those of its chosen options: DDB hangs an
   * option-style choice's grant on the chosen option, not the trait (Stoneborn Watchful Senses'
   * Survival).
   */
  #traitModifiers(trait: IDDBRacialTraitDefinition, { includeExcludedEffects = false, includeOptions = false } = {}) {
    const options = includeOptions
      ? (this.ddbData.character.options.race ?? [])
        .filter((option) => option.componentId === trait.id && option.componentTypeId === trait.entityTypeId)
        .map((option) => option.definition)
      : [];
    return DDBModifiers.getModifiers(this.ddbData, "race", includeExcludedEffects).filter((mod) =>
      (mod.componentId === trait.id && mod.componentTypeId === trait.entityTypeId)
      || options.some((option) => option.id === mod.componentId && option.entityTypeId === mod.componentTypeId));
  }

  /**
   * Record a character's picks on a trait advancement that offers a choice. The picks only fill
   * `value.chosen`: they never add a choice, as a resistance or skill DDB grants outright is already
   * carried by the trait itself.
   */
  #addPicks(advancement: I5eAdvancement, picks: string[]): I5eAdvancement {
    const configuration = (advancement.configuration ?? {}) as I5eAdvancementTrait["configuration"];
    if (this.isMuncher || picks.length === 0 || (configuration?.choices ?? []).length === 0) return advancement;
    const value = (advancement.value ?? {}) as { chosen?: string[] };
    value.chosen = [...new Set([...(value.chosen ?? []), ...picks])];
    advancement.value = value as I5eAdvancement["value"];
    return advancement;
  }

  // skills, e.g. variant human
  #generateSkillAdvancement(trait: IDDBRacialTraitDefinition) {
    // if (!["Skills"].includes(trait.name.trim())) return;

    const isSkillMod = (mod: IModifiersMod) => mod.type === "proficiency"
      && DICTIONARY.actor.skills.map((s) => s.subType).includes(mod.subType);
    const skillExplicitMods = this.#traitModifiers(trait).filter(isSkillMod);
    const advancement = this.advancementHelper.getSkillAdvancement({
      mods: skillExplicitMods,
      feature: trait,
      level: 0,
    });
    if (!advancement) return;

    const picks = this.#traitModifiers(trait, { includeOptions: true })
      .filter(isSkillMod)
      .map((mod) => DICTIONARY.actor.skills.find((s) => s.subType === mod.subType)?.name)
      .filter((name): name is T5eSkillKey => !!name)
      .map((name) => `skills:${name}`);
    this._addTraitAdvancement(trait, this.#addPicks(advancement.toObject() as I5eAdvancement, picks));
  }

  #generateLanguageAdvancement(trait: IDDBRacialTraitDefinition) {
    // if (!["Languages"].includes(trait.name.trim())) return;

    const mods = DDBModifiers.getModifiers(this.ddbData, "race")
      .filter((mod) => mod.componentId === trait.id && mod.componentTypeId === trait.entityTypeId);

    const advancement = this.advancementHelper.getLanguageAdvancement(mods, trait, 0);
    if (!advancement) return;

    // a faction pick ("Alliance") is an option under the trait, and the languages hang off it
    const picks = this.#traitModifiers(trait, { includeOptions: true })
      .filter((mod) => mod.type === "language")
      .map((mod) => AdvancementHelper.languageAdvancementKey(mod.friendlySubtypeName))
      .filter((key): key is string => !!key)
      .map((key) => `languages:${key}`);
    this._addTraitAdvancement(trait, this.#addPicks(advancement.toObject() as I5eAdvancement, picks));
  }

  #generateToolAdvancement(trait: IDDBRacialTraitDefinition) {
    // if (!["Tools"].includes(trait.name.trim())) return;

    const mods = DDBModifiers.getModifiers(this.ddbData, "race")
      .filter((mod) => mod.componentId === trait.id && mod.componentTypeId === trait.entityTypeId);

    const advancement = this.advancementHelper.getToolAdvancement({
      mods: mods,
      feature: trait,
      level: 0,
    });
    if (advancement) this._addTraitAdvancement(trait, advancement.toObject() as I5eAdvancement);
  }

  async #generateSpellAdvancement(trait: IDDBRacialTraitDefinition) {
    if (!DDBRace.FORCE_TRAIT_SPELL_ADVANCEMENT_ON_RACE.includes(trait.name.trim())) return;
    const advancements = await AdvancementHelper.getTraitSpellAdvancements({
      name: trait.name,
      species: this.fullName,
      description: trait.description,
      is2024: this.is2024,
    }, this.spellLinks);
    if (advancements) {
      advancements.forEach((advancement) => this._addAdvancement(advancement.toObject() as I5eAdvancement));
    }
  }

  async #generateFeatAdvancement(trait: IDDBRacialTraitDefinition) {
    if (!["Feats", "Feat", "Versatile"].includes(trait.name.trim())) return;

    const featCompendium = this._compendiums.feats;
    if (!featCompendium) {
      logger.warn(`Unable to find feats compendium, unable to generate feat advancement for trait ${trait.name}`);
      return;
    }

    const advancement = AdvancementHelper.createAdvancement(game.dnd5e.documents.advancement.ItemChoiceAdvancement);

    const uuids = featCompendium.index
      .filter((i) => {
        const prerequisite = foundry.utils.getProperty(i, "system.prerequisites.level") as string;
        if (prerequisite && prerequisite !== "") {
          if (parseInt(prerequisite) > 1) return false;
        }
        if (this.is2014) {
          if (foundry.utils.getProperty(i, "flags.ddbimporter.is2024")) return false;
        } else if (this.is2024) {
          if (foundry.utils.getProperty(i, "flags.ddbimporter.is2014")) return false;
          if (foundry.utils.getProperty(i, "system.type.subtype") !== "origin") return false;
        }
        return true;
      })
      .map((i) => i.uuid);

    // use our advancement mock to validate the update before we update advancement
    const update: I5eAdvancementItemChoice = {
      name: trait.name,
      hint: this.#traitHint(trait),
      configuration: {
        allowDrops: true,
        pool: Array.from(uuids).map((f) => {
          return { uuid: f };
        }),
        choices: {
          "0": {
            count: 1,
            replacement: false,
          },
        },
        type: "feat",
        restriction: {
          type: "feat",
          subtype: this.is2014 ? undefined : "origin",
        },
      },
    };
    advancement.updateSource(update as any);

    const advancementData = advancement.toObject() as I5eAdvancement;
    this._addTraitAdvancement(trait, advancementData);

    const feat = this.ddbData?.character?.feats?.find((f) =>
      f.componentId === trait.id
      && f.componentTypeId === trait.entityTypeId,
    );
    if (!feat) {
      logger.warn(`Unable to link advancement to feat`, { advancement, trait, this: this });
      return;
    };
    const featMatch = featCompendium.index.find((i: TIndexEntry) =>
      i.name === feat.definition.name
      && foundry.utils.getProperty(i, "flags.ddbimporter.id") === feat.definition.id,
    );
    if (!featMatch) {
      logger.warn(`Unable to link advancement to feat ${feat.definition.name}, this is probably because the feats have not been munched to the compendium`, { feat });
      return;
    }

    this.featLink.advancementId = advancementData._id ?? null;
    this.featLink.name = feat.definition.name;
    this.featLink.uuid = featMatch.uuid;

    // console.warn("Generated feat advancement link", {
    //   this: this,
    //   trait,
    //   feat,
    //   featMatch,
    //   featLink: this.featLink,
    //   advancement,
    //   toObject: advancement.toObject(),
    // });

    // this update is done later, once everything is built
    // we just add the hints to the feat here
    // const update = {
    //   value: {
    //     added: {
    //       "0": {
    //         // "IRs6OOXQk3AvK3GW": "Compendium.world.ddb-test2-ddb-feats.Item.cHie2wNgxBG9m62F"
    //       },
    //     },
    //   },
    // };

    // advancement.updateSource(update);
  }


  async #generateTraitChoiceAdvancement(trait: IDDBRacialTraitDefinition, choices: IDDBChoiceEntry[]) {
    logger.debug(`Generating choice trait advancement for trait ${trait.name} with ${choices.length} choices`);
    const keys = new Set<string>();
    const uuids = new Set<string>();
    const configChoices: Record<number, { count: number; replacement: boolean }> = {};
    let lowestLevel = 0;
    // a lineage trait offers its lineages itself, as dnd5e's species content does, at level 0 like
    // the official trait (DDB labels the pick "Level 1"), so a species added before any class
    // already asks for it
    const isLineageChoice = SpeciesLineage.isChoiceTrait(trait.name, this);

    for (const choice of choices) {
      // build a list of options for each choice
      const choiceRegex = /level (\d+) /i;
      const choiceLevel = (choice.label ?? "").match(choiceRegex);
      const level = isLineageChoice
        ? 0
        : choiceLevel && choiceLevel.length > 1
          ? parseInt(choiceLevel[1])
          : (trait.requiredLevel ?? 0);
      const currentCount = configChoices[level]?.count ?? 0;

      if (lowestLevel === 0) lowestLevel = level;
      if (level < lowestLevel) lowestLevel = level;

      configChoices[level] = { count: currentCount + 1, replacement: false };

      const key = `${choice.componentTypeId}-${choice.type}-${trait.requiredLevel ?? 0}-${level}`;
      const choiceDefinition = this.ddbData.character.choices.choiceDefinitions.find((def) => def.id === `${choice.componentTypeId}-${choice.type}`);
      if (!choiceDefinition) {
        logger.warn(`Could not find choice definition for ${key}`);
        continue;
      }
      const choiceOptions = choiceDefinition.options
        .filter((o) => choice.optionIds.includes(o.id));

      if (choiceOptions.length === 0) {
        logger.warn(`Could not find choice options for ${key} with option Ids: ${choice.optionIds.join(", ")}`, {
          this: this, trait,
          choice,
          choiceDefinition,
          key,
        });
        continue;
      }
      keys.add(key);

      const traits: ITraitIndexEntry[] = [];

      for (const option of choiceOptions) {

        // documents of the retired per-lineage species (SpeciesLineageMigration) are never offered,
        // and a lineage choice trait offers its lineage documents: a munch from before the lineage
        // model left its options under DDB's names ("Draconic Ancestry: Black Dragon") with the same
        // DDB ids until the migration retires them
        const current = (entries: ITraitIndexEntry[]) => {
          const live = entries.filter((entry) => !SpeciesLineage.isRetiredDocument(entry));
          const lineageOptions = isLineageChoice ? live.filter((entry) => SpeciesLineage.isOptionDocument(entry)) : [];
          return lineageOptions.length > 0 ? lineageOptions : live;
        };
        const compendiumFeature: ITraitIndexEntry | null = current(this.getCompendiumIxByFlagsAll<ITraitIndexEntry>(["traits"], { // action feature
          componentId: option.id,
          is2014: this.is2014,
          is2024: this.is2024,
          "dndbeyond.entityRaceId": this.race.entityRaceId,
          // classId: this.ddbParentClassDefinition.id,
        }))[0]
        ?? this.#ownTraitDocuments(current(this.getCompendiumIxByFlagsAll<ITraitIndexEntry>(["traits"], { // choice feature
          // option documents carry the id of the trait that offers them. Species of one group share
          // a trait's option documents, which keep the race id of whichever species wrote them, so
          // match on the trait
          "id": trait.id,
          "isChoiceFeature": true,
          is2014: this.is2014,
          is2024: this.is2024,
          "dndbeyond.choice.optionId": option.id,
        })), trait.name)[0]
        ?? this.getCompendiumIxByFlags(["feats"], { // feat choice
          id: option.id,
        });

        if (compendiumFeature) {
          traits.push(compendiumFeature);
          uuids.add(compendiumFeature.uuid);
        } else if (this.isMuncher) {
          logger.info(`Could not find choice trait option id ${option.id} (${option.label}) for trait ${trait.name}`, {
            this: this,
            trait,
            option,
          });
        }
      }

      this.choiceMap.set(key, traits);
      foundry.utils.setProperty(CONFIG.DDBI, `muncher.debug.race.${this.name}${this.version}.trait.${trait.name}.compendiumChoices`, traits);
    }

    if (uuids.size === 0) {
      // Most choice traits have no option documents: ability score, skill, size and language picks,
      // and single-document traits that hold every option (Celestial Revelation, Large Form). Only
      // a trait whose option documents exist, none of them the picked ones, is a missed choice.
      const optionDocuments = this.getCompendiumIxByFlagsAll<ITraitIndexEntry>(["traits"], {
        "id": trait.id,
        "isChoiceFeature": true,
        is2014: this.is2014,
        is2024: this.is2024,
      });
      const message = `No valid traits found for advancement of trait ${trait.name}`;
      if (optionDocuments.length > 0) {
        logger.warn(`${message}: none of the ${optionDocuments.length} option documents in the compendium is a picked option`, { trait, choices });
      } else {
        logger.debug(`${message}: the compendium has no option documents for it`);
      }
      return;
    }
    if (Object.keys(configChoices).length === 0) {
      logger.warn(`No valid choices found for advancement of trait ${trait.name}, you can ignore this message unless you think this trait should offer an advancement choice.`);
      return;
    }

    // a lineage trait restricts the pick to lineage documents where the system has that subtype. A
    // lineage is picked once: the "you can replace" in its table belongs to a lineage's cantrip
    // (High Elf), not the lineage
    const forceReplace = DDBRace.FORCE_ADVANCEMENT_REPLACE.includes(trait.name);
    const replacementText = isLineageChoice ? "" : trait.description ?? trait.snippet ?? "";
    this.configChoices[trait.name] = AdvancementHelper.getChoiceReplacements(replacementText, lowestLevel, configChoices, forceReplace);
    const advancement = AdvancementHelper.createAdvancement(game.dnd5e.documents.advancement.ItemChoiceAdvancement);

    const updateData: I5eAdvancementItemChoice = {
      name: utils.nameString(trait.name),
      hint: this.#traitHint(trait),
      configuration: {
        restriction: {
          type: "race",
          ...(isLineageChoice && SystemHelpers.dnd5eSupports("lineageSubtype") ? { subtype: "lineage" } : {}),
        },
        choices: configChoices,
        type: "feat",
        pool: Array.from(uuids).map((f) => {
          return { uuid: f };
        }),
        allowDrops: true,
      },
      icon: "icons/magic/symbols/cog-orange-red.webp",
    };

    advancement.updateSource(updateData as any);

    // console.warn(`Generated choice advancement for feature ${feature.name}:`, {
    //   advancement,
    //   this: this,
    //   feature,
    //   choices,
    //   uuids,
    // });


    this._addTraitAdvancement(trait, advancement.toObject() as I5eAdvancement, { onSpecies: !isLineageChoice });
  }


  async #generateTraitOptionAdvancement(trait: IDDBRacialTraitDefinition, options: IDDBOptionEntry[]) {
    logger.debug(`Generating choice trait option advancement for trait ${trait.name} with ${options.length} options`);

    const uuids = new Set<string>();
    const configChoices: Record<number, { count: number; replacement: boolean }> = {};
    const lowestLevel = 0;

    for (const option of options) {
      // {
      //   "componentId": 13856091,
      //   "componentTypeId": 1960452172,
      //   "definition": {
      //     "id": 3727501,
      //     "entityTypeId": 306912077,
      //     "name": "Breath Weapon (Cold)",
      //     "description": "<p>When you take the Attack action on your turn, you can replace one of your attacks with an exhalation of magical energy in either a 15-foot Cone or a 30-foot Line that is 5 feet wide (choose the shape each time). Each creature in that area must make a Dexterity saving throw (DC 8 plus your Constitution modifier and Proficiency Bonus). On a failed save, a creature takes 1d10 Cold damage. On a successful save, a creature takes half as much damage. This damage increases by 1d10 when you reach character levels 5 (2d10), 11 (3d10), and 17 (4d10).</p>\r\n<p>You can use this Breath Weapon a number of times equal to your Proficiency Bonus, and you regain all expended uses when you finish a Long Rest.</p>",
      //     "snippet": "When you take the Attack action on your turn, you can replace one attack with a breath weapon that is a 15-ft. Cone or a 30-ft. Line that’s 5 ft. wide (choose the shape each time). Each creature must make a DC {{savedc:con}} Dex. saving throw taking {{1+((1+characterlevel)/6)@rounddown}}<strong>d10</strong> Cold damage on a failed save or half as much damage on a success.",
      //     "activation": null,
      //     "sourceId": null,
      //     "sourcePageNumber": 187,
      //     "creatureRules": [],
      //     "spellListIds": []
      //   }
      // },
      const traits: ITraitIndexEntry[] = [];

      // matched on the trait rather than the species: species sharing a trait share its options
      const matchFlags = {
        "id": option.componentId,
        "isChoiceFeature": true,
        "is2014": this.is2014,
        "is2024": this.is2024,
        "dndbeyond.choice.parentName": trait.name,
        "entityTypeId": option.componentTypeId,
        "dndbeyond.choice.entityTypeId": option.definition.entityTypeId,
      };

      const compendiumFeatures: ITraitIndexEntry[] = this.#ownTraitDocuments(
        this.getCompendiumIxByFlagsAll<ITraitIndexEntry>(["traits"], matchFlags), trait.name,
      );

      if (compendiumFeatures) {
        traits.push(...compendiumFeatures);
        for (const compendiumFeature of compendiumFeatures) {
          uuids.add(compendiumFeature.uuid);
        }
      } else if (this.isMuncher) {
        logger.verbose(`Could not find choice trait compendium options for trait ${trait.name}`, {
          this: this,
          trait,
          option,
        });
      }

      // build a list of options for each choice
      const level = trait.requiredLevel ?? 0;
      configChoices[level] = { count: 1, replacement: false };

      this.choiceMap.set(`${option.componentId}-${option.componentTypeId}`, traits);
      foundry.utils.setProperty(CONFIG.DDBI, `muncher.debug.race.${this.name}${this.version}.trait.${trait.name}.compendiumOptions`, traits);
    }

    if (uuids.size === 0) {
      logger.warn(`No valid traits options found for advancement of trait ${trait.name}, you can ignore this message unless you think this trait should offer an advancement choice.`);
      return;
    }
    if (Object.keys(configChoices).length === 0) {
      logger.warn(`No valid options found for advancement of trait ${trait.name}, you can ignore this message unless you think this trait should offer an advancement choice.`);
      return;
    }

    const forceReplace = DDBRace.FORCE_ADVANCEMENT_REPLACE.includes(trait.name);
    this.configChoices[trait.name] = AdvancementHelper.getChoiceReplacements(trait.description ?? trait.snippet ?? "", lowestLevel, configChoices, forceReplace);
    const advancement = AdvancementHelper.createAdvancement(game.dnd5e.documents.advancement.ItemChoiceAdvancement);

    const advancementData: I5eAdvancementItemChoice = {
      name: utils.nameString(trait.name),
      hint: this.#traitHint(trait),
      configuration: {
        restriction: {
          type: "race",
        },
        choices: configChoices,
        type: "feat",
        pool: Array.from(uuids).map((f) => {
          return { uuid: f };
        }),
        allowDrops: true,
      },
      icon: "icons/magic/symbols/cog-orange-red.webp",
    };
    advancement.updateSource(advancementData as any);

    // console.warn(`Generated choice advancement for feature ${feature.name}:`, {
    //   advancement,
    //   this: this,
    //   feature,
    //   choices,
    //   uuids,
    // });


    this._addTraitAdvancement(trait, advancement.toObject() as I5eAdvancement, { onSpecies: true });
  }

  async #generateTraitAdvancementChoicesIfOption(trait: IDDBRacialTraitDefinition) {
    logger.verbose(`Attempting to generate choice advancement for trait ${trait.name} without explicit choices`);
    const optionMatches = (this.ddbData.character.options["race"] ?? [])
      .filter(
        (option) =>
          trait.entityTypeId == option.componentTypeId
          && trait.id == option.componentId
          && !DICTIONARY.parsing.nonItemChoiceLabels.includes(option.definition.name),
      );
    if (optionMatches.length === 0) return;
    await this.#generateTraitOptionAdvancement(trait, optionMatches);
  }

  async #generateTraitAdvancementChoices(raceTraits: IDDBRacialTraitDefinition[]) {
    // for choice traits such as fighting styles:
    // for each trait with typ3 choices, build an item choice advancement
    // then search for matching traits from the choicedefintiions.
    for (const trait of raceTraits) {
      // ensure we have fleshed out choice data
      DDBDataUtils.getChoices({
        ddb: this.ddbData,
        type: "race",
        feat: trait,
        selectionOnly: false,
      });

      if (DDBRace.FORCE_TRAIT_GRANT.includes(trait.name)) {
        logger.debug(`Skipping trait for choice advancement: ${trait.name}`);
        continue;
      }

      const choices = (this.ddbData.character.choices.race ?? [])
        .filter((choice) =>
          [3, 8].includes(choice.type) // choice feature
          && (!choice.defaultSubtypes || choice.defaultSubtypes.length === 0) // this kind of feature grants a fixed thing
          && choice.componentId === trait.id
          // DDB includes empty choice placeholders with no options (Mycelian's Ability Score
          // Increase), as it does for class features
          && choice.optionIds.length > 0,
        );

      logger.verbose(`Checking trait for choices: ${trait.name}`, { trait, this: this, choices });
      if (choices.length === 0) {
        await this.#generateTraitAdvancementChoicesIfOption(trait);
        continue;
      }


      // TODO: determine if different traits at each level, if so, create multiple advancements
      await this.#generateTraitChoiceAdvancement(trait, choices);
    }
  }

  async #generateTraitAdvancements() {
    logger.debug(`Parsing ${this.name} traits for advancement`);
    // a lineage trait's companion spells trait ("Azeroth Elven Lineage Spells") is never built, as
    // the picked option grants the spells, but a munch from before the lineage model left one in the
    // compendium for the grant to match
    const raceTraits = this.race.racialTraits
      .map((t) => t.definition)
      .filter((trait) =>
        !DDBRace.EXCLUDED_FEATURE_ADVANCEMENTS.includes(trait.name)
        || (this.is2014 && DDBRace.EXCLUDED_FEATURE_ADVANCEMENTS_2014.includes(trait.name)))
      .filter((trait) => !SpeciesLineage.spellsTraitParent(trait.name, this));
    for (const trait of raceTraits) {
      await this.#generateTraitAdvancementFromCompendiumMatch(trait);
    }

    // for choice traits such as fighting styles:
    // for each trait with typ3 choices, build an item choice advancement
    // then search for matching traits from the choicedefintiions.
    await this.#generateTraitAdvancementChoices(raceTraits);
    this.#generateAncestryGrants();

    foundry.utils.setProperty(CONFIG.DDBI, `muncher.debug.race.${this.name}${this.version}.choiceMap`, this.choiceMap);


  }

  #generateConditionAdvancement(trait: IDDBRacialTraitDefinition) {
    // a lineage trait's table lists every lineage's resistance; the picked lineage option carries
    // its own (DDBChoiceFeature._generateLineageTraitAdvancement)
    if (SpeciesLineage.isChoiceTrait(trait.name, this)) return;
    // TO DO: Dragonborn Resistance choice advancement
    const advancement = this.advancementHelper.getConditionAdvancement(this.#traitModifiers(trait), trait, 0);
    if (!advancement) return;

    // resistances are effect-excluded modifiers, which getModifiers drops by default
    const picks = AdvancementHelper.conditionValuesFromMods(
      this.#traitModifiers(trait, { includeExcludedEffects: true, includeOptions: true }),
    );
    this._addTraitAdvancement(trait, this.#addPicks(advancement.toObject() as I5eAdvancement, picks));
  }

  /**
   * Finds a match in the compendium trait for the given feature.
   *
   * @param {IDDBRacialTraitDefinition} trait The trait to find a match for.
   * @returns {object|undefined} - The matched feature, or undefined if no match is found.
   */
  #getTraitCompendiumMatch(trait: IDDBRacialTraitDefinition): TIndexEntry | null {
    const traitCompendium = this._compendiums.traits;
    if (!traitCompendium) {
      return null;
    }
    logger.debug(`Getting trait match for ${trait.name}`);
    const traitName = utils.nameString(trait.name);

    const lineageSpecies = SpeciesLineage.isLineageSpecies(this);
    const findTraits = (excludeFlags: Record<string, string | boolean | number> = {}, looseMatch = true) => {
      const results = traitCompendium.index.filter((match: TIndexEntry) => {
        const matchFlags: IDDBImporterFlags = foundry.utils.getProperty(match, "flags.ddbimporter.featureMeta") as IDDBImporterFlags
          ?? foundry.utils.getProperty(match, "flags.ddbimporter") as IDDBImporterFlags;
        if (!matchFlags) return false;
        const matchName = (foundry.utils.getProperty(matchFlags, "originalName") as string)?.trim()
          ?? (match.name as string)?.trim();
        const nameMatch = traitName.toLowerCase() === matchName.toLowerCase();
        const isIdMatch = trait.id === matchFlags.id;
        // the lineage choice species of different books share names ("Elf", Fey Ancestry) but never
        // trait ids, so theirs match by id only
        if (!isIdMatch && lineageSpecies) return false;
        if (!nameMatch && looseMatch) {
          const containsMatch = traitName.toLowerCase().includes(matchName);
          if (!containsMatch || !isIdMatch) return false;
        } else if (!looseMatch && (!nameMatch || !isIdMatch)) {
          // the exact pass is the tie break between same-named traits of one species group (the
          // 2014 subraces share their base race's Keen Senses), so the name and the id must match
          return false;
        }
        for (const [key, value] of Object.entries(excludeFlags)) {
          if (matchFlags[key as keyof IDDBImporterFlags] === value) return false;
        }

        // documents of the retired per-lineage species carry isLineage and are never matched
        if (matchFlags.isLineage) return false;
        // species of one group share trait documents within a ruleset only (the 2024 Elf and the
        // 2014 Elves both have a Keen Senses, granting different things), and the lineage choice
        // species (SpeciesLineage) only among themselves: the Lorwyn-Shadowmoor Elf's Elven Lineage
        // is not the 2024 Elf's
        const matchSpecies = { baseRaceName: matchFlags.baseRaceName, is2014: Boolean(matchFlags.is2014) };
        return matchFlags.fullRaceName == this.race.fullName
          || (matchFlags.groupName == this.groupName
            && Boolean(matchFlags.is2014) === this.is2014
            && SpeciesLineage.isLineageSpecies(matchSpecies) === SpeciesLineage.isLineageSpecies(this));
      });
      return results;
    };

    const exactMatches = findTraits.call(this, {}, false);
    // compendium updates find a document by name, so a renamed trait (Elven Lineage was "Elven")
    // leaves its old document behind: between exact matches, the current name wins
    const exactMach = exactMatches.length > 1
      ? exactMatches.filter((match) => utils.nameString(foundry.utils.getProperty(match, "name") as string) === traitName)
      : exactMatches;
    const firstPass = findTraits.call(this);

    if (firstPass.length === 1) {
      return firstPass[0];
    } else if (firstPass.length > 1) {
      const secondPass = findTraits.call(this, {
        "isChoice": true,
      });
      if (secondPass.length === 1) {
        return secondPass[0];
      } else if (secondPass.length > 1 && exactMach.length === 1) {
        return exactMach[0];
      } else if (secondPass.length > 1) {
        logger.warn(`Multiple compendium trait matches found for trait ${trait.name}, even after filtering choices. This is likely okay and a choice feature will be generated`, {
          firstPass,
          secondPass,
          exactMach,
          trait,
          this: this,
        });
      } else {
        logger.warn(`Unable to find match found for trait ${trait.name}.`, {
          firstPass,
          secondPass,
          exactMach,
          trait,
          this: this,
        });
      }


    }
    return null;
  }


  async #generateTraitAdvancementFromCompendiumMatch(trait: IDDBRacialTraitDefinition) {
    const traitMatch = this.#getTraitCompendiumMatch(trait);

    if (!traitMatch) return;
    const traitMatchName = traitMatch.name;
    if (!traitMatchName) {
      logger.warn(`Compendium trait match for ${trait.name} has no name, skipping advancement`);
      return;
    }

    const shouldInclude = !DDBRace.EXCLUDED_FEATURE_ADVANCEMENTS.includes(trait.name)
      || (this.is2014 && DDBRace.EXCLUDED_FEATURE_ADVANCEMENTS_2014.includes(trait.name));
    if (!shouldInclude) return;

    if (this.traitAdvancementUuids.has(traitMatch.uuid)) return;
    this.traitAdvancementUuids.add(traitMatch.uuid);

    const requiredLevel = trait.requiredLevel ?? DICTIONARY.parsing.traitRequiredLevels[trait.name] ?? 0;
    const levelAdvancement = this.traitAdvancements.findIndex((advancement) => advancement.level === requiredLevel);

    if (levelAdvancement == -1) {
      const advancement = AdvancementHelper.createAdvancement(game.dnd5e.documents.advancement.ItemGrantAdvancement);
      this._advancementMatches.traits[advancement._id] = {};
      this._advancementMatches.traits[advancement._id][traitMatchName] = traitMatch.uuid;

      const update: I5eAdvancementItemGrant = {
        configuration: {
          items: [{ uuid: traitMatch.uuid }],
        },
        value: {},
        level: requiredLevel,
        name: "Traits",
        icon: "",
        classRestriction: "",
      };
      advancement.updateSource(update as unknown as Parameters<typeof advancement.updateSource>[0]);
      const obj = advancement.toObject() as I5eAdvancement;
      this.traitAdvancements.push(obj);
      this._addAdvancement(obj);
    } else {
      const existingAdvancement = this.traitAdvancements[levelAdvancement] as I5eAdvancementItemGrant;
      existingAdvancement.configuration.items ??= [];
      existingAdvancement.configuration.items.push({
        uuid: traitMatch.uuid,
        optional: false,
      });
      const existingId = existingAdvancement._id;
      if (existingId) {
        this._advancementMatches.traits[existingId][traitMatchName] = traitMatch.uuid;
      } else {
        // _addAdvancement always stamps an _id, so this should never happen
        logger.warn(`Trait advancement for level ${requiredLevel} is missing an id`, { trait, traitMatch });
      }
    }
  }

  linkSpells(ddbCharacter: DDBCharacter) {
    logger.debug("Linking Spells to Race", {
      DDBRace: this,
      ddbCharacter,
    });

    const validSpells = ddbCharacter.data.spells.filter((spell) => {
      return spell.flags.ddbimporter?.dndbeyond.lookup === "race"
        && !spell.flags.ddbimporter?.dndbeyond.usesSpellSlot;
    });

    const advancementRecord = ddbCharacter.data.race.system.advancement;
    if (!advancementRecord) {
      logger.warn("Race has no advancement record, unable to link spells");
      return;
    }

    for (const [id, advancement] of Object.entries(advancementRecord)) {
      if (!foundry.utils.hasProperty(advancement, "configuration.spell")) continue;
      const spellLinkMatch = this.spellLinks.find((l) => l.advancementId === id);
      if (!spellLinkMatch) continue;

      const a = advancement as I5eAdvancement; // restore full advancement shape

      const addedSpells: I5eAdvancementItemChoiceValueAdded | I5eAdvancementItemGrantValueAdded = {};
      let ability;

      for (const spell of validSpells) {
        const spellUuidMatch = (spellLinkMatch.uuids ?? []).find((l) =>
          l.name.toLowerCase() === spell.flags.ddbimporter?.originalName?.toLowerCase(),
        );
        if (!spellUuidMatch) continue;
        if (!spell._id) {
          logger.warn(`Spell ${spell.name} is missing an id, unable to link to race advancement`);
          continue;
        }

        if (spell.flags.ddbimporter?.dndbeyond.ability) ability = spell.flags.ddbimporter.dndbeyond.ability;
        logger.debug(`Advancement Race ${a._id} found Spell ${spell.name} (${spellUuidMatch.uuid})`);

        if (a.type === "ItemChoice") {
          if (!foundry.utils.hasProperty(addedSpells, "0")) {
            addedSpells["0"] = {};
          }
          (addedSpells as I5eAdvancementItemChoiceValueAdded)["0"][spell._id] = spellUuidMatch.uuid;
        } else {
          addedSpells[spell._id] = spellUuidMatch.uuid;
        }
        foundry.utils.setProperty(spell, "flags.dnd5e.sourceId", spellUuidMatch.uuid);
        AdvancementOrigin.link(spell, this.data, a._id);
      }

      a.value = {
        ability,
        added: addedSpells,
      } as unknown as typeof a.value;

      advancementRecord[id] = a;

    }

  }

  /** Whether a trait document is one of a trait's options: options carry the DDB option id. */
  static isTraitOption(flags: unknown): boolean {
    const optionId = foundry.utils.getProperty(flags as object ?? {}, "dndbeyond.choice.optionId");
    return optionId !== undefined && optionId !== null && optionId !== "";
  }

  /**
   * The character's document for a compendium trait or trait option: same DDB id, and same option.
   * DDB numbers an option from its option list (2024 Breath Weapon (Acid)) differently on each
   * character, so an option is also found by its name within the trait.
   */
  static #characterTraitDocument(entry: TIndexEntry, documents: TAdvancementHolderDocument[]): TAdvancementHolderDocument | undefined {
    const flags = foundry.utils.getProperty(entry, "flags.ddbimporter") as IDDBImporterItemFlags | undefined;
    if (!flags?.id) return undefined;
    const candidates = documents.filter((doc) => {
      const docFlags = doc.flags?.ddbimporter;
      return docFlags?.type === "race" && docFlags.id === flags.id && Boolean(doc._id);
    });
    const sameName = (doc: TAdvancementHolderDocument) => utils.nameString(doc.name) === utils.nameString(entry.name ?? "");
    if (!DDBRace.isTraitOption(flags)) {
      // the trait itself: its own document, or the character's single pick merged into it
      return candidates.find((doc) => !DDBRace.isTraitOption(doc.flags?.ddbimporter)) ?? candidates.find(sameName);
    }
    const optionId = String(foundry.utils.getProperty(flags, "dndbeyond.choice.optionId"));
    return candidates.find((doc) => String(foundry.utils.getProperty(doc, "flags.ddbimporter.dndbeyond.choice.optionId")) === optionId)
      ?? candidates.find(sameName);
  }

  /**
   * Record the character's traits on the species' advancements, as dnd5e does when it grants them:
   * the trait grants, the option picked for each trait choice (Draconic Ancestry), and the items a
   * picked ancestry option grants (its Breath Weapon and resistance). Each item gets the granting
   * advancement as its origin, so dnd5e removes and re-adds them with the species.
   */
  #linkTraitAdvancements(documents: TAdvancementHolderDocument[]) {
    const race = this.ddbCharacter.data.race;
    const record = race?.system.advancement as Record<string, I5eAdvancement> | undefined;
    const index = this._compendiums.traits?.index;
    if (!race || !record || !index) return;
    const indexEntry = (uuid: string) => index.find((i: TIndexEntry) => i.uuid === uuid) as TIndexEntry | undefined;
    const characterLevel = this.ddbCharacter.totalLevels;
    // an item another advancement already grants (a feat from Versatile) is left alone
    const claimedElsewhere = (doc: TAdvancementHolderDocument, holderId: string) => {
      const origin = foundry.utils.getProperty(doc, "flags.dnd5e.advancementOrigin") as string | undefined;
      return Boolean(origin?.includes(".") && !origin.startsWith(`${holderId}.`));
    };

    const linkGrant = (holder: TAdvancementHolderDocument | I5eRaceItem, advancement: I5eAdvancement) => {
      if (!holder._id || !advancement._id || (advancement.level ?? 0) > characterLevel) return;
      const added: Record<string, string> = {};
      for (const item of (advancement.configuration as { items?: { uuid: string }[] }).items ?? []) {
        const entry = indexEntry(item.uuid);
        const doc = entry ? DDBRace.#characterTraitDocument(entry, documents) : undefined;
        if (!doc?._id || claimedElsewhere(doc, holder._id)) continue;
        added[doc._id] = item.uuid;
        foundry.utils.setProperty(doc, "flags.dnd5e.sourceId", item.uuid);
        AdvancementOrigin.link(doc, holder, advancement._id);
      }
      if (Object.keys(added).length > 0) advancement.value = { added } as unknown as I5eAdvancement["value"];
    };

    for (const advancement of Object.values(record)) {
      if (advancement.type === "ItemGrant") linkGrant(race, advancement);
    }

    const linkChoice = (holder: TAdvancementHolderDocument | I5eRaceItem, advancement: I5eAdvancement) => {
      if (!holder._id || !advancement._id) return;
      const configuration = advancement.configuration as I5eAdvItemChoiceConfig;
      const picks: { doc: TAdvancementHolderDocument; uuid: string }[] = [];
      for (const { uuid } of configuration.pool ?? []) {
        const entry = indexEntry(uuid);
        const doc = entry ? DDBRace.#characterTraitDocument(entry, documents) : undefined;
        if (!doc?._id || doc === holder || claimedElsewhere(doc, holder._id) || picks.some((pick) => pick.doc === doc)) continue;
        picks.push({ doc, uuid });
      }
      const added: Record<string, Record<string, string>> = {};
      const levels = Object.entries(configuration.choices ?? {})
        .map(([level, choice]) => ({ level: Number(level), count: Number((choice as { count?: number }).count ?? 1) }))
        .filter((choice) => choice.level <= characterLevel)
        .sort((a, b) => a.level - b.level);
      for (const { level, count } of levels) {
        for (const pick of picks.splice(0, count)) {
          (added[level] ??= {})[pick.doc._id as string] = pick.uuid;
          foundry.utils.setProperty(pick.doc, "flags.dnd5e.sourceId", pick.uuid);
          AdvancementOrigin.link(pick.doc, holder, advancement._id);
          // the picked ancestry carries its grants as the compendium copy does
          const grants = this.ancestryGrantPatches.find((patch) => patch.uuid === pick.uuid);
          if (!grants) continue;
          FeatureAdvancements.merge(pick.doc, grants.advancements);
          const pickRecord = ("advancement" in pick.doc.system ? pick.doc.system.advancement : undefined) as Record<string, I5eAdvancement> | undefined;
          for (const grant of grants.advancements) {
            const held = grant._id ? pickRecord?.[grant._id] : undefined;
            if (held) linkGrant(pick.doc, held);
          }
        }
      }
      if (Object.keys(added).length === 0) return;
      advancement.value = { added, replaced: {} };
      logger.debug(`Linked species choice ${advancement.title ?? advancement._id}`, { added });
    };

    const choiceIds = new Set([...this.speciesTraitChoices.values()].map((choice) => choice.advancementId));
    for (const advancement of Object.values(record)) {
      if (advancement.type !== "ItemChoice" || !advancement._id || !choiceIds.has(advancement._id)) continue;
      linkChoice(race, advancement);
    }

    // a lineage choice trait offers its lineages from its own item (SpeciesLineage), which the
    // species grant above has already given its origin
    for (const entry of this.ownedTraitAdvancements.values()) {
      if (!SpeciesLineage.isChoiceTrait(entry.trait.name, this)) continue;
      const holder = documents.find((doc) => doc.flags?.ddbimporter?.id === entry.trait.id
        && doc.flags.ddbimporter?.type === "race"
        && !DDBRace.isTraitOption(doc.flags.ddbimporter)
        && "advancement" in doc.system);
      const holderRecord = (holder && "advancement" in holder.system ? holder.system.advancement : undefined) as Record<string, I5eAdvancement> | undefined;
      if (!holder || !holderRecord) continue;
      for (const { _id: id, type } of entry.advancements) {
        const advancement = id ? holderRecord[id] : undefined;
        if (type === "ItemChoice" && advancement) linkChoice(holder, advancement);
      }
    }
  }

  linkFeatures() {
    logger.debug("Linking Advancements to Feats for Race", {
      DDBRace: this,
      ddbCharacter: this.ddbCharacter,
    });

    this.attachTraitAdvancements([...this.ddbCharacter.data.features, ...this.ddbCharacter.data.actions]);
    this.#linkTraitAdvancements([...this.ddbCharacter.data.features, ...this.ddbCharacter.data.actions]);

    const featLinkName = this.featLink.name;
    const featLinkUuid = this.featLink.uuid;
    const featLinkId = this.featLink.advancementId;
    if (featLinkName === null || featLinkUuid === null || featLinkId === null) {
      // no feat advancement link was generated, so there is nothing to match
      logger.debug("No feat link found for race, skipping feat advancement linking");
      return;
    }

    // the feat choice sits on the species, or on its trait's item (Versatile)
    const race = this.ddbCharacter.data.race;
    const advancementsOf = (doc: TAdvancementHolderDocument | I5eRaceItem) =>
      ("advancement" in doc.system ? doc.system.advancement : undefined) as Record<string, I5eAdvancement> | undefined;
    const holder: TAdvancementHolderDocument | I5eRaceItem | undefined = advancementsOf(race)?.[featLinkId]
      ? race
      : [...this.ddbCharacter.data.features, ...this.ddbCharacter.data.actions].find((doc) =>
        doc.flags?.ddbimporter?.type === "race" && advancementsOf(doc)?.[featLinkId],
      );
    const advancement = holder ? advancementsOf(holder)?.[featLinkId] : undefined;
    if (!holder || !advancement) {
      logger.debug("Feat advancement not found on the species or its traits, skipping feat linking", { featLink: this.featLink });
      return;
    }
    // the trait's own origin first, so the feat it grants inherits the species as its root
    if (holder !== race && !foundry.utils.hasProperty(holder, "flags.dnd5e.advancementOrigin")) {
      AdvancementOrigin.link(holder, race);
    }

    const addedFeats: Record<string, string> = {};
    for (const feat of this.ddbCharacter.data.features) {
      const isMatch = feat.type === "feat"
        && feat.system.type.value === "feat"
        && feat.flags.ddbimporter?.type === "feat"
        && feat.name.startsWith(featLinkName);

      if (!isMatch || !feat._id) continue;

      logger.debug(`Advancement Race ${featLinkId} found Feature ${feat.name} (${featLinkUuid})`);
      addedFeats[feat._id] = featLinkUuid;
      foundry.utils.setProperty(feat, "flags.dnd5e.sourceId", featLinkUuid);
      AdvancementOrigin.link(feat, holder, featLinkId);
    }

    if (Object.keys(addedFeats).length > 0) {
      advancement.value = {
        added: {
          "0": addedFeats,
        },
      };
    }
    logger.debug("Processed race advancements", race.system.advancement);
  }

  // #generateHTMLSenses() {
  //   const textDescription = AdvancementHelper.stripDescription(this.data.system.description.value);

  //   // You can see in dim light within 60 feet of you as if it were bright light, and in darkness as if it were dim light
  //   // You can see in dim light within 120 feet of you as if it were bright light and in darkness as if it were dim light.
  //   const darkVisionRegex = /you can see in dim light within (\d+) feet of you as if it were bright light/im;
  //   const darkVisionMatch = textDescription.match(darkVisionRegex);

  //   if (darkVisionMatch) {
  //     this.data.system.senses.darkvision = parseInt(darkVisionMatch[1]);
  //   }
  // }

  #generateSenses() {
    // const ranges = (this.data.system.senses.ranges ?? {}) as Record<string, any>;
    const ranges: T5eSenseRanges = this.data.system.senses?.ranges ?? {};
    for (const senseName in ranges) {
      const basicOptions = {
        subType: senseName,
      };
      const senseModifiers = [
        ...DDBModifiers.filterModifiers((this.ddbData.character?.modifiers?.race ?? []), "sense", basicOptions),
        ...DDBModifiers.filterModifiers((this.ddbData.character?.modifiers?.race ?? []), "set-base", basicOptions),
      ];
      senseModifiers
        // we remove senses that are granted as part of a choice feature for the species
        .filter((mod) => !DDBModifiers.isChoiceOptionModifier(this.ddbData, mod))
        .forEach((mod) => {
          const key = senseName as keyof T5eSenseRanges;
          if (Number.isInteger(mod.value) && parseInt(String(mod.value)) > (ranges[key] ?? 0)) {
            ranges[key] = parseInt(String(mod.value));
          }
        });
    }
  }

  #fix2024DragonBorn() {
    if (!this.data.name.startsWith("Dragonborn")) return;
    const breathWeapon: I5eAdvancementScaleValue = {
      _id: foundry.utils.randomID(),
      type: "ScaleValue",
      configuration: {
        distance: { units: "" },
        identifier: `breath-weapon`,
        type: "dice",
        scale: {
          1: {
            number: 1,
            faces: 10,
          },
          5: {
            number: 2,
            faces: 10,
          },
          11: {
            number: 3,
            faces: 10,
          },
          17: {
            number: 4,
            faces: 10,
          },
        },
      },
      value: {},
      name: `Breath Weapon Dice`,
      icon: null,
    };
    this._addAdvancement(breathWeapon as unknown as I5eAdvancement);
  }

  #fix2024Aasimar() {
    if (!this.data.name.startsWith("Aasimar")) return;
    const advancementRecord = this.data.system.advancement ?? {};
    for (const key of Object.keys(advancementRecord)) {
      const advancement = advancementRecord[key];
      if (advancement.name !== "Celestial Revelation") continue;
      advancement.type = "ItemGrant";
      // reshape the choice configuration into an ItemGrant configuration
      const configuration = advancement.configuration as Record<string, any>;
      configuration.items = foundry.utils.deepClone(configuration.pool);
      delete configuration.pool;
      delete configuration.choices;
      delete configuration.allowDrops;
      advancementRecord[key] = advancement;
    }
  }

  #advancementFixes() {
    if (this.is2014) return;
    this.#fix2024DragonBorn();
    this.#fix2024Aasimar();

  }

  async build() {
    try {
      await this._generateRaceImage();
    } catch (e) {
      logger.error("Error generating race image, probably because you don't have permission to browse the host file system.", { e });
    }

    await this._buildCompendiumIndex("traits", this._indexFilter.traits);
    await this._buildCompendiumIndex("feats", this._indexFilter.feats);

    for (const t of this.race.racialTraits) {
      const trait = t.definition;
      logger.debug(`Processing trait: ${trait.name}`, {
        trait,
        this: this,
      });
      this.#addFeatureDescription(trait);
      this.#typeCheck(trait);
      this.#flightCheck(trait);

      this.#generateSkillAdvancement(trait);
      this.#generateLanguageAdvancement(trait);
      this.#generateToolAdvancement(trait);
      this.#generateFeatAdvancement(trait);
      this.#generateConditionAdvancement(trait);
      await this.#generateSpellAdvancement(trait);
    }

    await this.#generateTraitAdvancements();
    this.#generateAbilityAdvancement();
    this.#advancementFixes();
    this.#generateSenses();

    // set final type
    foundry.utils.setProperty(this.data, "system.type.value", this.type);

    // finally a tag parse to update the description
    const description = this.data.system.description;
    if (description) {
      description.value = DDBReferenceLinker.parseTags(description.value);
    }

    logger.debug("Race generated", { DDBRace: this });
  }

  static async getRacialTraitsLookup(racialTraits: IDDBRacialTraitDefinition[], fail = true): Promise<TIndexEntry[]> {
    const compendium = CompendiumHelper.getCompendiumType("traits", fail);
    if (compendium) {
      const flags = ["name", "flags.ddbimporter.entityRaceId", "flags.ddbimporter.baseName"];
      const index = await compendium.getIndex({ fields: flags });
      const traitIndex = await index.filter((i) => racialTraits.some((orig) => i.name === orig.name)) as unknown as TIndexEntry[];
      return traitIndex;
    } else {
      return [];
    }
  }

  _buildPendingSpeciesDocument(): I5eRaceItem {
    const race = foundry.utils.deepClone(this.data);
    const advancementRecord = race.system.advancement ?? {};
    for (const [id, advancement] of Object.entries(advancementRecord) as [string, any][]) {
      delete advancement.value;
      advancementRecord[id] = advancement;
    }
    return race;
  }

  /**
   * Builds the compendium species document for an already parsed character. The mule munch parses
   * species before their traits are written to the compendium, so it rebuilds each species with this
   * once the traits exist, otherwise the species would carry no trait advancements. With the traits
   * in the compendium it also writes the advancements built from each trait onto its compendium copy.
   */
  static async buildPendingSpeciesDocument(ddbCharacter: DDBCharacter): Promise<I5eRaceItem | null> {
    const ddb = ddbCharacter.source?.ddb;
    if (!ddb) return null;
    const traits = ddb.character.race.racialTraits.map((r) => r.definition);
    const compendiumRacialTraits = await DDBRace.getRacialTraitsLookup(traits, false);
    const ddbRace = new DDBRace({ ddbCharacter, compendiumRacialTraits });
    await ddbRace.build();
    await FeatureAdvancements.write(ddbRace.traitAdvancementPatches());
    return ddbRace._buildPendingSpeciesDocument();
  }

  static async writePendingSpeciesDocuments(races: I5eRaceItem[], update: boolean | null) {
    if (!races || races.length === 0) return;
    const traitCompendiumFolders = new DDBCompendiumFolders("traits");
    await traitCompendiumFolders.loadCompendium("traits");
    for (const race of races) {
      await traitCompendiumFolders.createSubTraitFolders(race);
    }
    const speciesHandler = await DDBItemImporter.buildHandler(
      "race", races, update ?? false, DDBRace.SPECIES_HANDLER_OPTIONS,
    );
    await speciesHandler.buildIndex(DDBRace.SPECIES_HANDLER_OPTIONS.indexFilter);
  }

  async addToCompendium(update: boolean | null, compendiumImportTypes: string[] = ["species"], { collectOnly = false } = {}) {
    if (!compendiumImportTypes.includes("species")) return;
    const race = this._buildPendingSpeciesDocument();
    this.pendingSpeciesDocument = race;
    if (collectOnly) return;

    await DDBRace.writePendingSpeciesDocuments([race], update);
    await FeatureAdvancements.write(this.traitAdvancementPatches());
  }

}

