export {};

global {

  /** A character feature or action document that can hold advancements moved off its class or species. */
  type TAdvancementHolderDocument = T5eFeatureMixinDataTypes | I5eFeatItem | I5eWeaponItem | I5eEquipmentItem | I5eBackgroundItem;

  /** A compendium spell reference as returned by _getSpellUuidsFromFeatureSpellData */
  interface IDDBSpellLinkUuid {
    name: string;
    uuid: string;
    _id?: string;
    img?: string;
  }

  /** A spell grant entry produced by parseHTMLSpellAdvancementDataForTraits */
  interface IDDBSpellLinkGrant {
    name: string;
    level: number | string;
    amount: string;
  }

  /** A spell choice entry produced by parseHTMLSpellAdvancementDataForTraits */
  interface IDDBSpellLinkChoice {
    level: number | string;
    spellList?: string;
    amount?: string;
  }

  /**
   * An entry pushed into a parser's spellLinks array by AdvancementHelper.
   *
   * - getCantripChoiceAdvancement  -> type "choice", choices: string[],          uuids present
   * - getSpellChoiceAdvancement    -> type "choice", choices: ISpellLinkChoice,  uuids absent
   * - getCantripGrantAdvancement   -> type "grant",  choices: string[],          uuids present
   * - getSpellGrantAdvancement     -> type "grant",  choices: ISpellLinkGrant[], uuids present
   */
  interface IDDBSpellLink {
    type: "choice" | "grant";
    advancementId: string;
    choices: string[] | IDDBSpellLinkGrant[] | IDDBSpellLinkChoice | ISpellAdvancementGrant[];
    uuids?: IDDBSpellLinkUuid[];
    level: number | string;
  }

  type TAdvancementFeatureDefinitions = TDDBFeatureMixinDefinitions | IDDBClassDefinitionFeature;

  interface ISpellAdvancementGrant {
    level: number;
    name: string;
    /** Free casts: a number or formula, "" for unlimited, undefined when the text is silent. */
    amount?: string;
    /** Rest that restores the free casts, "lr" when the text does not say. */
    period?: "sr" | "lr";
    /** Free casts a short rest restores when a long rest restores them all ("regain one expended use"). */
    shortRestRecovery?: string;
    /** Sorcery points spent to cast the spell instead of a spell slot. */
    sorceryPoints?: number;
    /** The free cast is one use of the feature itself rather than a count of its own. */
    featureUses?: boolean;
    /** No sentence gives a free, at will, innate or sorcery point cast: the spell is only cast with spell slots. */
    slotCast?: boolean;
  }

  interface IBasicAdvancementParseResponse {
    choices: string[];
    grants: string[];
    number: number;
    allowReplacements?: boolean;
    hint?: string;
    // further choices beside the main one, such as the faction language picked before two others
    extraChoices?: { count: number; pool: string[] }[];
  }

  interface ISpellCastingAbilitiesParseResponse {
    hint: string;
    abilities: string[];
    properties: I5eActivityCastSpellProperties[];
    concentration: boolean;
  }

  interface ISpellAdvancementChoice {
    level: number;
    spellList: string;
    amount: string;
    /** dnd5e spell school keys the chosen spell must come from (Fey Touched: div, enc) */
    schools?: string[];
    /** How many spells the choice takes when more than one (Coven Witch, Trickster's Toolbox: 2) */
    count?: number;
  }

  interface IParsedSpellAdvancementData {
    spellListCantripChoice: string | null;
    spellListCantripChoiceNum?: number | string | null;
    spellListChoiceReplace?: boolean;
    cantripChoices: string[];
    cantripGrants: string[];
    spellGrants: ISpellAdvancementGrant[];
    spellChoices: ISpellAdvancementChoice[];
    hint: string;
  }

  /** An Ability Score Improvement advancement configuration read from a 2014 race's text. */
  interface IDDBRaceAbilityScoreConfig {
    fixed: Partial<Record<T5eAbility, number>>;
    points: number;
    cap: number;
    locked: T5eAbility[];
  }

  interface IAdvancementGetterOptions  {
    mods: IModifiersMod[];
    feature: TAdvancementFeatureDefinitions;
    availableToMulticlass?: boolean;
    level: number;
  }

  interface IAdvancementGetterCantripGrantAdvancement {
    choices?: string[];
    abilities?: string[];
    hint?: string;
    name: string;
    spellLinks: IDDBSpellLink[];
    is2024?: boolean;
    spellData?: I5eSpellItem[];
    /** Character level the grant applies at; 0 applies it whenever the item is added (feats). */
    level?: number;
  }

  interface IAdvancementGetterCantripChoiceAdvancement extends IAdvancementGetterCantripGrantAdvancement {
    grants?: string[];
    spellListChoice?: string | null;
    choiceLevel?: number;
    count?: number;
    allowReplacements?: boolean;
  }

  type TPreparedSpellValue =
    typeof CONFIG.DND5E.spellPreparationStates.always.value
    | typeof CONFIG.DND5E.spellPreparationStates.prepared.value
    | typeof CONFIG.DND5E.spellPreparationStates.unprepared.value;

  interface IAdvancementGetterSpellGrantAdvancement {
    spellGrants: ISpellAdvancementGrant[];
    abilities?: string[];
    hint?: string;
    name: string;
    spellLinks: IDDBSpellLink[];
    method?: "innate" | "spell" | "pact";
    requireSlot?: boolean;
    prepared?: TPreparedSpellValue;
    level?: number | string;
    is2024: boolean;
    forceNoAmount?: boolean;
    spellData?: I5eSpellItem[];
  }

  interface IAdvancementGetterSpellChoiceAdvancement {
    spellChoice: ISpellAdvancementChoice;
    abilities?: string[];
    hint?: string;
    name: string;
    spellLinks: IDDBSpellLink[];
    method?: "innate" | "spell" | "pact";
    requireSlot?: boolean;
    prepared?: TPreparedSpellValue;
    level?: number | string;
    is2024: boolean;
    spellData?: I5eSpellItem[];
    choiceLevel?: number | string;
    choices?: string[];
    allowReplacements?: boolean;
    count?: number;
  }

}
