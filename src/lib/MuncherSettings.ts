import logger from "./Logger";
import utils from "./Utils";
import PatreonHelper from "./PatreonHelper";
import * as Secrets from "./Secrets";
import FileHelper from "./FileHelper";
import DDBSources from "./DDBSources";
import DDBProxy from "./DDBProxy";
import { DICTIONARY, SETTINGS } from "../config/_module";
import SystemHelpers from "./SystemHelpers";
import DDBMuleHandler from "../muncher/DDBMuleHandler";
import { speciesKey, speciesRulesVersion } from "./SpeciesIdentity";

function getActivitySnippetSetting(): ISettingsPolicyExpandedItem {
  return {
    name: "add-ddb-snippets-to-activities",
    isChecked: utils.getSetting<boolean>("add-ddb-snippets-to-activities"),
    enabled: true,
    hint: "Adds D&D Beyond's short snippet to newly imported activity cards. Activities derived from actions use the matching action's snippet or description. Re-import to add or remove snippets.",
    label: "Add DDB Snippets to Activities?",
  };
}

const MuncherSettings = {

  disableCharacterActiveEffectSettings: (html: string) => {
    $(html).find("#character-import-policy-add-midi-effects").prop("checked", false);
    game.settings.set(SETTINGS.MODULE_ID, "character-update-policy-add-midi-effects", false);
    $(html).find("#character-import-policy-active-effect-copy").prop("checked", false);
    game.settings.set(SETTINGS.MODULE_ID, "character-update-policy-active-effect-copy", false);
    MuncherSettings.setCatIntegration(false);
  },

  setRecommendedCharacterActiveEffectSettings: (html: string) => {
    $(html).find("#character-import-policy-add-midi-effects").prop("checked", SystemHelpers.effectModules().hasCore);
    game.settings.set(SETTINGS.MODULE_ID, "character-update-policy-add-midi-effects", SystemHelpers.effectModules().hasCore);
    $(html).find("#character-import-policy-active-effect-copy").prop("checked", false);
    game.settings.set(SETTINGS.MODULE_ID, "character-update-policy-active-effect-copy", false);
    MuncherSettings.setCatIntegration(SystemHelpers.effectModules().catInstalled);
  },

  /** Checkbox name (and data-section) of the Coven's Automation Toolkit switch on the character and muncher tabs. */
  CAT_INTEGRATION_SECTION: "cat-ddbi-integration",

  /**
   * The Coven's Automation Toolkit switch. It shows and sets CAT's own world setting
   * (cat.ddbiIntegration) rather than a DDB Importer one, so the same box appears on the character
   * and muncher tabs and only a GM can change it.
   * @param subject what CAT applies its automations to, for the hint
   */
  catIntegrationConfig: (subject: string): ISettingsPolicyExpandedItem => {
    const catInstalled = SystemHelpers.effectModules().catInstalled;
    const integrationAvailable = SystemHelpers.catIntegrationAvailable();
    const icon = MuncherSettings.getInstalledIcon("catInstalled");
    const gmNote = integrationAvailable && !game.user?.isGM ? "<br><i>This is a world setting, only a GM can change it.</i>" : "";
    const versionNote = catInstalled && !integrationAvailable
      ? "<br><i>This Coven's Automation Toolkit release does not offer the DDB Importer integration yet, update it to use this option.</i>"
      : "";
    return {
      name: MuncherSettings.CAT_INTEGRATION_SECTION,
      isChecked: SystemHelpers.catIntegrationEnabled(),
      label: "Use Automations from Coven's Automation Toolkit?",
      hint: `Coven's Automation Toolkit ${icon} applies automations from your enabled automation sources to ${subject}, such as Cauldron of Plentiful Resources, Gambit's Premades and Midi-QOL. Set up Coven's Automation Toolkit and its automation sources before importing with this option selected. Requires Coven's Automation Toolkit ${icon}.<br>These will replace any effects created by DDB Importer.${gmNote}${versionNote}`,
      enabled: integrationAvailable && (game.user?.isGM ?? false),
    };
  },

  /** Set Coven's Automation Toolkit's integration switch and keep every open copy of the checkbox in step. */
  setCatIntegration: async (checked: boolean): Promise<void> => {
    await SystemHelpers.setCatIntegration(checked);
    // the character and muncher tabs render the box under different ids, but share the data-section
    $(`[data-section="${MuncherSettings.CAT_INTEGRATION_SECTION}"]`).prop("checked", SystemHelpers.catIntegrationEnabled());
  },

  getInstalledIcon: (name: string) => {
    return foundry.utils.getProperty(SystemHelpers.effectModules(), name) ? "<i class='fas fa-check-circle' style='color: green'></i>" : "<i class='fas fa-times-circle' style='color: red'></i> ";
  },

  getCharacterImportSettings: (): ICharacterImportSettings => {
    const importPolicies: ISettingsPolicyItem[] = [
      {
        name: "character-update-policy-name",
        isChecked: utils.getSetting<boolean>("character-update-policy-name"),
        label: "Name",
      },
      {
        name: "character-update-policy-hp",
        isChecked: utils.getSetting<boolean>("character-update-policy-hp"),
        label: "HP",
      },
      {
        name: "character-update-policy-xp",
        isChecked: utils.getSetting<boolean>("character-update-policy-xp"),
        label: "XP",
      },
      {
        name: "character-update-policy-hit-die",
        isChecked: utils.getSetting<boolean>("character-update-policy-hit-die"),
        label: "Hit Die",
      },
      {
        name: "character-update-policy-image",
        isChecked: utils.getSetting<boolean>("character-update-policy-image"),
        label: "Image",
      },
      {
        name: "character-update-policy-bio",
        isChecked: utils.getSetting<boolean>("character-update-policy-bio"),
        label: "Bio",
      },
      {
        name: "character-update-policy-languages",
        isChecked: utils.getSetting<boolean>("character-update-policy-languages"),
        label: "Languages",
      },
      {
        name: "character-update-policy-spell-use",
        isChecked: utils.getSetting<boolean>("character-update-policy-spell-use"),
        label: "Spell Slots",
      },
      {
        name: "character-update-policy-inspiration",
        isChecked: utils.getSetting<boolean>("character-update-policy-inspiration"),
        label: "Inspiration",
      },
      {
        name: "character-update-policy-class",
        isChecked: utils.getSetting<boolean>("character-update-policy-class"),
        label: "Classes",
      },
      {
        name: "character-update-policy-feat",
        isChecked: utils.getSetting<boolean>("character-update-policy-feat"),
        label: "Features",
      },
      {
        name: "character-update-policy-weapon",
        isChecked: utils.getSetting<boolean>("character-update-policy-weapon"),
        label: "Weapons",
      },
      {
        name: "character-update-policy-equipment",
        isChecked: utils.getSetting<boolean>("character-update-policy-equipment"),
        label: "Other Equipment",
      },
      {
        name: "character-update-policy-currency",
        isChecked: utils.getSetting<boolean>("character-update-policy-currency"),
        label: "Currency",
      },
      {
        name: "character-update-policy-spell",
        isChecked: utils.getSetting<boolean>("character-update-policy-spell"),
        label: "Spells",
      },
    ];

    // checked keeps the Foundry value on re-import, the inverse of the update targets above
    const retainConfig: ISettingsPolicyExpandedItem[] = [
      {
        name: "character-update-policy-retain-uses",
        isChecked: utils.getSetting<boolean>("character-update-policy-retain-uses"),
        label: "Keep spent uses",
        hint: "Keep the spent uses of features and items from Foundry rather than D&D Beyond. Spent uses are kept, so when the maximum rises on a level up the uses left rise with it. Individual items can also be set in their DDB Importer item config.",
        enabled: true,
      },
      {
        name: "character-update-policy-retain-activity-uses",
        isChecked: utils.getSetting<boolean>("character-update-policy-retain-activity-uses"),
        label: "Keep spent activity uses",
        hint: "Keep the spent uses of individual activities from Foundry. Many activity uses only exist in Foundry and are otherwise reset on every import.",
        enabled: true,
      },
      {
        name: "character-update-policy-retain-quantity",
        isChecked: utils.getSetting<boolean>("character-update-policy-retain-quantity"),
        label: "Keep item quantity",
        hint: "Keep the quantity of inventory items (ammunition, potions, gear) from Foundry. While this is on, quantity changes made on D&D Beyond for items already on the character are not imported; items new to the character still import with the D&D Beyond quantity.",
        enabled: true,
      },
      {
        name: "character-update-policy-hp-keep-damage",
        isChecked: utils.getSetting<boolean>("character-update-policy-hp-keep-damage"),
        label: "Keep damage taken",
        hint: "When HP is updated, keep the damage taken from Foundry: the new current HP is the new maximum less the damage the character had taken. Has no effect when HP is not updated, which keeps the Foundry hit points unchanged.",
        enabled: true,
      },
      {
        name: "character-update-policy-hp-keep-temp",
        isChecked: utils.getSetting<boolean>("character-update-policy-hp-keep-temp"),
        label: "Keep temporary hit points",
        hint: "When HP is updated, keep the temporary hit points from Foundry instead of the D&D Beyond value. Has no effect when HP is not updated, which keeps the Foundry hit points unchanged.",
        enabled: true,
      },
    ];

    const reviewConfig: ISettingsPolicyExpandedItem[] = [
      {
        name: "character-update-policy-review-play-state",
        isChecked: utils.getSetting<boolean>("character-update-policy-review-play-state"),
        label: "Review differences before importing",
        hint: "When importing from this window, list the spent uses, quantities, hit points, inspiration, hit dice, spell slots and death saves that differ between Foundry and D&D Beyond, and choose which to keep for each. The settings above pick the starting choice. Cancelling the review cancels the import.",
        enabled: true,
      },
    ];

    const effectModulesAvailable = SystemHelpers.effectModules();
    const generateMidiEffects = utils.getSetting<boolean>("character-update-policy-add-midi-effects");
    if (generateMidiEffects && !effectModulesAvailable.hasCore) {
      game.settings.set(SETTINGS.MODULE_ID, "character-update-policy-add-midi-effects", false);
    }

    const installedModulesText = `
<p>Some Active Effects do not require any external modules, many of these will be created regardless of what settings are checked here, some will need these options checked.</p>
<p>Some Active Effects need DAE${MuncherSettings.getInstalledIcon("daeInstalled")}, and although not required, it is <em>strongly recommended</em> if generating active effects with DDB Importer.</p>
<p>The following modules are entirely optional but offer pretty animations for your spells and attacks (Automated Animations${MuncherSettings.getInstalledIcon("autoAnimationsInstalled")}). DAE${MuncherSettings.getInstalledIcon("daeInstalled")} offers several effect options that are useful but not provided by the core system. Automated Conditions 5e${MuncherSettings.getInstalledIcon("ac5eInstalled")} can help with those weird situational advantages and similar. Aura Effects${MuncherSettings.getInstalledIcon("auraeffectsInstalled")} offers support for things like Paladin auras, as well as more automated effects for spells such as Spike Growth.</p>
<p>For games looking for high levels of automation, particularly around spells and more complex character features such as Battle Master Manoeuvres, then the "Midi-QOL" suite is required. This will allow varying degrees of automation from auto-calculating hit rolls, advantage damage, and even applying it for you (if desired).</p>
<p>For high automation games you will need some additional modules, but are otherwise not required: Midi-QOL${MuncherSettings.getInstalledIcon("midiQolInstalled")}.</p>
`;
    const importConfig: ISettingsPolicyExpandedItem[] = [
      {
        name: "character-update-policy-use-inbuilt-icons",
        isChecked: utils.getSetting<boolean>("character-update-policy-use-inbuilt-icons"),
        label: "Use Inbuilt Icons",
        hint: "Use icons from the inbuilt dictionary? (High coverage of items, feats, and spells).",
        enabled: true,
      },
      {
        name: "character-update-policy-use-srd-icons",
        isChecked: utils.getSetting<boolean>("character-update-policy-use-srd-icons"),
        label: "Use SRD Icons",
        hint: "Use icons from the SRD compendium? (This can take a while).",
        enabled: true,
      },
      {
        name: "character-update-policy-use-ddb-spell-icons",
        isChecked: utils.getSetting<boolean>("character-update-policy-use-ddb-spell-icons"),
        label: "Use DDB Spell School Icons",
        hint: "Use spell school icons from D&DBeyond?",
        enabled: true,
      },
      {
        name: "character-update-policy-use-ddb-item-icons",
        isChecked: utils.getSetting<boolean>("character-update-policy-use-ddb-item-icons"),
        label: "Use D&DBeyond equipment icons?",
        hint: "Use equipment icons from D&DBeyond where they exist?",
        enabled: true,
      },
      {
        name: "character-update-policy-use-ddb-generic-item-icons",
        isChecked: utils.getSetting<boolean>("character-update-policy-use-ddb-generic-item-icons"),
        label: "Use D&DBeyond generic item icons?",
        hint: "Use D&D Beyond generic item type images, if available? (final fallback)",
        enabled: true,
      },
      {
        name: "character-update-policy-use-combined-description",
        isChecked: utils.getSetting<boolean>("character-update-policy-use-combined-description"),
        label: "Use short snippets?",
        hint: "If selected will use the short snippet snippet, with the full description in a collapsed box.",
        enabled: true,
      },
      {
        name: "add-description-to-chat",
        isChecked: utils.getSetting<boolean>("add-description-to-chat"),
        label: "Use short description for chat?",
        hint: "Use the short description for the chat card? (otherwise will use normal description).",
        enabled: true,
      },
      getActivitySnippetSetting(),
      // {
      //   name: "use-actions-as-features",
      //   isChecked: utils.getSetting<boolean>("character-update-policy-use-actions-as-features"),
      //   description:
      //     "Import D&D Beyond Actions as Features, not weapons.",
      //   enabled: true,
      // },
      // {
      //   name: "use-action-and-feature",
      //   isChecked: utils.getSetting<boolean>("character-update-policy-use-action-and-feature"),
      //   description:
      //     "[CAUTION] If a feature is marked as an action, import both the action and the feature. This might lead to some weird behaviour.",
      //   enabled: true,
      // },
      {
        name: "character-update-policy-ignore-non-ddb-items",
        isChecked: utils.getSetting<boolean>("character-update-policy-ignore-non-ddb-items"),
        label: "Ignore non-DDB items?",
        hint:
          "Ignore items on character sheet that have not been imported from D&D Beyond? This will remove items that have been removed from the DDB character since the last import, but will keep items added to the character within Foundry.",
        enabled: true,
      },
      {
        name: "character-update-policy-create-companions",
        isChecked: utils.getSetting<boolean>("character-update-policy-create-companions"),
        label: "Generate companion actors?",
        hint: "Generate summon monster actors? (Requires item/actor create permissions)",
        enabled: true,
      },
    ];

    const sourcesConfig: ISettingsPolicyExpandedItem[] = [
      {
        name: "character-update-policy-import-full-spell-list",
        isChecked: utils.getSetting<boolean>("character-update-policy-import-full-spell-list"),
        label: "Import full spell list?",
        hint:
          "If a Cobalt Cookie is set, import all available spells for prepared casters classes such as Clerics, where spells can be changed out on a long rest.",
        enabled: true,
      },
      {
        name: "character-update-policy-import-all-cantrips",
        isChecked: utils.getSetting<boolean>("character-update-policy-import-all-cantrips"),
        label: "Import all cantrips for 2024 Wizard/Artificer?",
        hint:
          "2024 Wizards and Artificers can change a cantrip per long rest, import all available cantrips (respects other source settings on this page). Unavailabe in self hosted proxy.",
        enabled: !DDBProxy.isCustom(true),
      },
      {
        name: "character-update-policy-use-active-sources",
        isChecked: utils.getSetting<boolean>("character-update-policy-use-active-sources"),
        label: "Restrict imported spells to allowed sources?",
        hint:
          "Use allowed source on DDB when adding spells to character.",
        enabled: true,
      },
      {
        name: "character-update-policy-remove-2024",
        isChecked: utils.getSetting<boolean>("character-update-policy-remove-2024"),
        label: "Remove 2024 Spells?",
        hint:
          "Removes 2024 spells from character imports, and removes (Legacy) suffix on spell names.",
        enabled: true,
      },
      {
        name: "character-update-policy-remove-legacy",
        isChecked: utils.getSetting<boolean>("character-update-policy-remove-legacy"),
        label: "Remove Legacy Spells?",
        hint:
          "Removes legacy spells from character imports.",
        enabled: true,
      },
      {
        name: "character-update-policy-item-spell-legacy-postfix",
        isChecked: utils.getSetting<boolean>("character-update-policy-item-spell-legacy-postfix"),
        label: "Add (Legacy) to item spell casts?",
        hint:
          "Adds the (Legacy) suffix to the names of the cast activities on items that cast legacy spells, such as \"Fireball (Staff of Fire) (Legacy)\". Off, the cast is named without the suffix, as \"Fireball (Staff of Fire)\".",
        enabled: true,
      },
    ];

    const compendiumSourcesConfig: ISettingsPolicyExpandedItem[] = [
      {
        name: "character-update-policy-use-override",
        isChecked: utils.getSetting<boolean>("character-update-policy-use-override"),
        label: "Replace Items using those in your Override compendium",
        hint:
          "Use existing items from <i>ddb-import Override compendium</i>, rather than parsing from DDB. This is useful if you want to place customised items into the compendium for use by characters.",
        enabled: true,
      },
      // {
      //   name: "character-update-policy-use-existing",
      //   isChecked: utils.getSetting<boolean>("character-update-policy-use-existing"),
      //   label: "[Caution] Replace Items using ddb-importer compendiums",
      //   hint:
      //     "Use existing items from <i>ddb-import compendiums</i>, rather than parsing from DDB. This is useful if you have customised the items in the compendium, although you will lose any custom effects applied by this module e.g. Improved Divine Smite. Please consider marking the item you wish to keep as ignored by import instead.",
      //   enabled: true,
      // },
    ];

    const devConfig: ISettingsPolicyExpandedItem[] = [
      {
        name: "character-update-policy-add-features-to-compendiums-dev",
        isChecked: utils.getSetting<boolean>("character-update-policy-add-features-to-compendiums-dev"),
        label: "[EXPERIMENTAL] Import features to compendiums?",
        hint:
          "Adds classes (if level20), class features, backgrounds, species, species traits, and feats to your DDB Importer compendiums.",
        enabled: true,
      },
    ];

    const effectImportConfig: ISettingsPolicyExpandedItem[] = [
      {
        name: "character-update-policy-add-midi-effects",
        isChecked: effectModulesAvailable.hasCore && utils.getSetting<boolean>("character-update-policy-add-midi-effects"),
        label: "Generate MidiQOL Automation Effects?",
        hint: `Generates high degree of automation Effects for MidiQOL? <br> <i>This is not recommended for new users to Foundry.</i><br> Requires MidiQOL ${MuncherSettings.getInstalledIcon("midiQolInstalled")} module.<br>These will replace any effects created by DDB Importer.`,
        enabled: effectModulesAvailable.hasCore,
      },
      MuncherSettings.catIntegrationConfig("the imported character"),
      {
        name: "character-update-policy-active-effect-copy",
        isChecked: utils.getSetting<boolean>("character-update-policy-active-effect-copy"),
        label: "Retain Active Effects?",
        hint:
          "Retain existing Active Effects, this will try and transfer any existing effects on the actor such as custom effects, effects from conditions or existing spells. An item's retained effects are matched to the newly imported ones by name and replace them, keeping their links to the item's activities, so your edits win over the importer's version. Effects the importer generates that you had deleted are added back, and custom effects are kept. Untick this option if you experience <i>odd</i> behaviour.",
        enabled: true,
      },
    ];

    const syncConfig: ISettingsPolicyExpandedItem[] = [
      {
        name: "sync-policy-action-use",
        isChecked: utils.getSetting<boolean>("sync-policy-action-use"),
        label: "Action Uses",
        enabled: false,
      },
      {
        name: "sync-policy-currency",
        isChecked: utils.getSetting<boolean>("sync-policy-currency"),
        label: "Currency",
        enabled: true,
      },
      {
        name: "sync-policy-deathsaves",
        isChecked: utils.getSetting<boolean>("sync-policy-deathsaves"),
        label: "Death Saves",
        enabled: true,
      },
      {
        name: "sync-policy-equipment",
        isChecked: utils.getSetting<boolean>("sync-policy-equipment"),
        label: "Equipment",
        enabled: true,
      },
      {
        name: "sync-policy-condition",
        isChecked: utils.getSetting<boolean>("sync-policy-condition"),
        label: "Conditions/Exhaustion",
        enabled: true,
      },
      {
        name: "sync-policy-hitdice",
        isChecked: utils.getSetting<boolean>("sync-policy-hitdice"),
        label: "Hit Dice/Short Rest",
        enabled: true,
      },
      {
        name: "sync-policy-hitpoints",
        isChecked: utils.getSetting<boolean>("sync-policy-hitpoints"),
        label: "Hit Points",
        enabled: true,
      },
      {
        name: "sync-policy-inspiration",
        isChecked: utils.getSetting<boolean>("sync-policy-inspiration"),
        label: "Inspiration",
        enabled: true,
      },
      {
        name: "sync-policy-spells-prepared",
        isChecked: utils.getSetting<boolean>("sync-policy-spells-prepared"),
        label: "Spells Prepared",
        enabled: true,
      },
      {
        name: "sync-policy-spells-slots",
        isChecked: utils.getSetting<boolean>("sync-policy-spells-slots"),
        label: "Spell Slots",
        enabled: true,
      },
      {
        name: "sync-policy-spells-sync",
        isChecked: utils.getSetting<boolean>("sync-policy-spells-sync"),
        label: "Spells Known",
        enabled: false,
      },
      {
        name: "sync-policy-xp",
        isChecked: utils.getSetting<boolean>("sync-policy-xp"),
        label: "XP",
        enabled: true,
      },
    ];

    const extrasConfig: ISettingsPolicyExpandedItem[] = [];

    const uploadDir = utils.getSetting<string>("image-upload-directory");
    const dataDirSet = !FileHelper.BAD_DIRS.includes(uploadDir);
    const tier = PatreonHelper.getPatreonTier();
    const tiers = PatreonHelper.calculateAccessMatrix(tier);

    const result = {
      installedModulesText,
      importPolicies,
      retainConfig,
      reviewConfig,
      importConfig,
      extrasConfig,
      sourcesConfig,
      devMode: CONFIG.DDBI.DEV.enabled,
      devConfig,
      effectImportConfig,
      compendiumSourcesConfig,
      dataDirSet,
      syncConfig,
      tiers,
      version: CONFIG.DDBI.version ?? "",
    };

    return result;
  },


  updateActorSettings: async (_html: unknown, event: Event) => {
    const selection = (event.currentTarget as HTMLElement).dataset.section;
    const checked = (event.currentTarget as HTMLInputElement).checked;
    if (!selection) return;
    if (selection === MuncherSettings.CAT_INTEGRATION_SECTION) {
      await MuncherSettings.setCatIntegration(checked);
      return;
    }

    await utils.setSetting(selection, checked);
    logger.debug(`Updating munching-policy-${selection} to ${checked}`);

    switch (selection) {
      case "add-description-to-chat": {
        await game.settings.set(SETTINGS.MODULE_ID, "add-description-to-chat", checked);
        await game.settings.set(SETTINGS.MODULE_ID, "character-update-policy-use-combined-description", false);
        $("#character-import-policy-use-combined-description").prop("checked", false);
        break;
      }
      case "character-update-policy-use-combined-description": {
        await game.settings.set(SETTINGS.MODULE_ID, "add-description-to-chat", false);
        $("#character-import-policy-add-description-to-chat").prop("checked", false);
        break;
      }
      case "character-update-policy-remove-2024": {
        if (checked) {
          await game.settings.set(SETTINGS.MODULE_ID, "character-update-policy-remove-legacy", false);
          $("#character-import-policy-remove-legacy").prop("checked", false);
        }
        break;
      }
      case "character-update-policy-remove-legacy": {
        if (checked) {
          await game.settings.set(SETTINGS.MODULE_ID, "character-update-policy-remove-2024", false);
          $("#character-import-policy-remove-2024").prop("checked", false);
        }
        break;
      }
      // no default
    }
  },

  getCompendiumFolderLookups: (type: string): ICompendiumFolderStyle[] => {
    // dynamic setting name, so it cannot key into the registered settings type
    const compendiumFolderSetting = (game.settings.settings as Map<string, any>).get(`ddb-importer.munching-selection-compendium-folders-${type}`);
    const settingValue = utils.getSetting<string>(`munching-selection-compendium-folders-${type}`);

    const selections: ICompendiumFolderStyle[] = [];
    for (const [key, value] of Object.entries(compendiumFolderSetting.choices as Record<string, string>)) {
      selections.push({
        key: key,
        label: value,
        selected: key === settingValue,
      });
    }

    return selections;
  },

  /**
   * Builds the option list for a choices setting, marking the current value as selected.
   */
  getSettingChoiceLookups: (settingName: string): ISettingChoiceLookup[] => {
    const setting = (game.settings.settings as Map<string, any>).get(`${SETTINGS.MODULE_ID}.${settingName}`);
    const settingValue = utils.getSetting<string>(settingName);
    return Object.entries((setting?.choices ?? {}) as Record<string, string>).map(([key, label]) => ({
      key,
      label,
      selected: key === settingValue,
    }));
  },

  /**
   * The spell/item/monster rules version choices, with the system rules option naming the version
   * it currently resolves to.
   */
  getContentRulesChoices: (): ISettingChoiceLookup[] => {
    const systemRules = utils.getSetting<string>("rulesVersion", "dnd5e") === "modern" ? "2024" : "2014";
    return MuncherSettings.systemChoiceFirst(MuncherSettings.getSettingChoiceLookups("munching-policy-content-rules-version"))
      .map((choice) => (choice.key === "SYSTEM"
        ? { ...choice, label: `${choice.label} (${systemRules})` }
        : choice));
  },

  /**
   * Move the SYSTEM choice to the front. Object keys that look like integers ("2014", "2024") always
   * enumerate before string keys, so the registered choice order cannot put it first on its own.
   */
  systemChoiceFirst: (choices: ISettingChoiceLookup[]): ISettingChoiceLookup[] => [
    ...choices.filter((choice) => choice.key === "SYSTEM"),
    ...choices.filter((choice) => choice.key !== "SYSTEM"),
  ],

  /**
   * The class/species/feat/background rules version choices, with the system rules option naming
   * the version it currently resolves to. Older worlds store "" for system rules.
   */
  getCharacterRulesChoices: (): ISettingChoiceLookup[] => {
    const systemRules = utils.getSetting<string>("rulesVersion", "dnd5e") === "modern" ? "2024" : "2014";
    const stored = utils.getSetting<string>("munching-policy-character-class-rules-version") ?? "SYSTEM";
    const current = stored === "2014" || stored === "2024" ? stored : "SYSTEM";
    return MuncherSettings.systemChoiceFirst(MuncherSettings.getSettingChoiceLookups("munching-policy-character-class-rules-version"))
      .map((choice) => ({
        ...choice,
        label: choice.key === "SYSTEM" ? `${choice.label} (${systemRules})` : choice.label,
        selected: choice.key === current,
      }));
  },

  getMuncherSettings: (includeHomebrew = true): IMuncherSettings => {
    const cobalt = Secrets.getCobalt() != "";
    const betaKey = PatreonHelper.getPatreonKey() != "";
    const tier = PatreonHelper.getPatreonTier();
    const tiers = PatreonHelper.calculateAccessMatrix(tier);
    const effectModulesAvailable = SystemHelpers.effectModules();
    const campaignId = utils.getSetting<string>("campaign-id");
    const isCampaign = campaignId && campaignId !== "";
    const compendiumFolderMonsterStyles = MuncherSettings.getCompendiumFolderLookups("monster");
    const compendiumFolderSpellStyles = MuncherSettings.getCompendiumFolderLookups("spell");
    const compendiumFolderItemStyles = MuncherSettings.getCompendiumFolderLookups("item");
    const automationText = `Create MidiQoL Automation Effects for spells?<br>
<i>This is not recommended for new Foundry users.</i><br>
This applies some automation to the items, but do require the use of a number of external modules, including "Midi-QOL", which potentially introduces a much higher level of automation and complexity above the base Foundry system.<br>
These require the following modules: DAE${MuncherSettings.getInstalledIcon("daeInstalled")} and Midi-QOL${MuncherSettings.getInstalledIcon("midiQolInstalled")}} as a minimum.<br>
Effects can also be created to use Aura Effects${MuncherSettings.getInstalledIcon("auraeffectsInstalled")}.
`;

    const generateMidiEffects = utils.getSetting<boolean>("munching-policy-add-midi-effects");
    if (generateMidiEffects && !effectModulesAvailable.hasCore) {
      game.settings.set(SETTINGS.MODULE_ID, "munching-policy-add-midi-effects", false);
    }

    const bookFilter = DDBSources.getBookFilter();
    const enableSources = bookFilter.enabled;
    // only books inside the included categories actually restrict an import
    const sourcesSelected = bookFilter.effective.length > 0;
    const sourceNames = MuncherSettings.getSourcesLookups().filter((source) => source.selected).map((source) => source.label);
    const homebrewDescription = sourcesSelected
      ? "Include homebrew? SOURCES SELECTED! You can't import homebrew with a source filter selected"
      : "Include homebrew?";
    const sourceDescription = `Importing from the following sources only: ${sourceNames.join(", ")}`;

    const itemConfig = [
      {
        name: "munching-policy-use-ddb-item-icons",
        isChecked: utils.getSetting<boolean>("munching-policy-use-ddb-item-icons"),
        label: "Use DDB Item Images?",
        hint: "Use D&D Beyond item images, if available",
        enabled: true,
      },
      {
        name: "munching-policy-use-ddb-generic-item-icons",
        isChecked: utils.getSetting<boolean>("munching-policy-use-ddb-generic-item-icons"),
        label: "Use DDB Generic Item Images?",
        hint: "Use D&D Beyond generic item type images, if available (final fallback)",
        enabled: true,
      },
      {
        name: "munching-policy-add-midi-effects",
        isChecked: utils.getSetting<boolean>("munching-policy-add-midi-effects"),
        label: "Use MidiQOL Automation Effects?",
        hint: automationText,
        enabled: effectModulesAvailable.hasCore,
      },
      {
        name: "munching-policy-item-homebrew",
        isChecked: utils.getSetting<boolean>("munching-policy-item-homebrew"),
        label: "Include homebrew?",
        hint: homebrewDescription,
        enabled: !sourcesSelected,
      },
      {
        name: "munching-policy-item-homebrew-only",
        isChecked: utils.getSetting<boolean>("munching-policy-item-homebrew-only"),
        label: "Only import homebrew items?",
        hint: "Excludes non-homebrew items",
        enabled: !sourcesSelected,
      },
    ];

    const spellConfig = [
      {
        name: "munching-policy-use-ddb-spell-icons",
        isChecked: utils.getSetting<boolean>("munching-policy-use-ddb-spell-icons"),
        label: "Use DDB Spell School Images?",
        hint: "If no other icon, use the D&DBeyond spell school icon.",
        enabled: true,
      },
      {
        name: "munching-policy-add-midi-effects",
        isChecked: utils.getSetting<boolean>("munching-policy-add-midi-effects"),
        label: "Use MidiQOL Automation Effects?",
        hint: automationText,
        enabled: effectModulesAvailable.hasCore,
      },
      {
        name: "munching-policy-spell-homebrew",
        isChecked: utils.getSetting<boolean>("munching-policy-spell-homebrew"),
        label: "Include homebrew?",
        hint: homebrewDescription,
        enabled: !sourcesSelected,
      },
      {
        name: "munching-policy-spell-homebrew-only",
        isChecked: utils.getSetting<boolean>("munching-policy-spell-homebrew-only"),
        label: "Only import homebrew spells?",
        hint: "Excludes non-homebrew spells",
        enabled: !sourcesSelected,
      },
    ];

    const tokenizerReady = (game.modules.get("vtta-tokenizer")?.active || game.modules.get("tokenizer-2")?.active) ?? false;

    const basicMonsterConfig = [
      {
        name: "munching-policy-hide-description",
        isChecked: utils.getSetting<boolean>("munching-policy-hide-description"),
        label: "Hide monster actions?",
        hint: "Hides monster action description from players in chat.",
        enabled: true,
      },
      // temporarily disabled
      // {
      //   name: "monster-items",
      //   isChecked: utils.getSetting<boolean>("munching-policy-monster-items"),
      //   description: "[Experimental] Load attack/weapon items from DDB compendium instead of parsing action/attack? (Poor success rate).",
      //   enabled: true,
      // },
      {
        name: "munching-policy-monster-use-item-ac",
        isChecked: utils.getSetting<boolean>("munching-policy-monster-use-item-ac"),
        label: "Use item AC?",
        hint: "Use AC items instead of setting a flat AC? (Recommended if using spell effects like shield on NPC's).",
        enabled: true,
      },
      {
        name: "munching-policy-monster-retain-biography",
        isChecked: utils.getSetting<boolean>("munching-policy-monster-retain-biography"),
        label: "Retain existing biography?",
        hint: "Should monsters retain existing biography?",
        enabled: true,
      },
      {
        name: "munching-policy-monster-book-lore",
        isChecked: utils.getSetting<boolean>("munching-policy-monster-book-lore"),
        label: "Add lore from owned books?",
        hint: "D&D Beyond does not send the lore for many monsters (including every 2024 Monster Manual entry). Downloads each owned book whose monsters are missing it, the same way as the adventure importer, and adds the lore to the biography. Books you do not own are skipped.",
        enabled: true,
      },
      {
        name: "munching-policy-monster-strip-name",
        isChecked: utils.getSetting<boolean>("munching-policy-monster-strip-name"),
        label: "Clean name?",
        hint: "Strip uses and recharge information from action names?",
        enabled: true,
      },
      {
        name: "munching-policy-monster-set-legendary-resource-bar",
        isChecked: utils.getSetting<boolean>("munching-policy-monster-set-legendary-resource-bar"),
        label: "Set legendary resource bar?",
        hint: "Monsters display legendary resources on bar2? (Like the SRD Monsters).",
        enabled: true,
      },
      {
        name: "munching-policy-add-monster-midi-effects",
        isChecked: utils.getSetting<boolean>("munching-policy-add-monster-midi-effects"),
        label: "Use MidiQOL Automation Effects?",
        hint: `Generate Automation Effects that use Midi-QOL on monster attacks/features? <br>These are for a highly automated game, and are things such as managing abilities with conditions that have saves every round, or attacks which apply conditions such as frightened or prone.<br>Requires DAE${MuncherSettings.getInstalledIcon("daeInstalled")} and Midi-QOL${MuncherSettings.getInstalledIcon("midiQolInstalled")}.`,
        enabled: effectModulesAvailable.hasMonster,
      },
    ];

    const artDisabled = utils.getSetting<boolean>("munching-policy-disable-monster-art");
    const artMonsterConfig = [
      {
        name: "munching-policy-disable-monster-art",
        isChecked: artDisabled,
        label: "Disable monster art?",
        hint: "Disables all monster art fetching and setting.",
        enabled: true,
      },
      {
        name: "munching-policy-use-full-token-image",
        isChecked: utils.getSetting<boolean>("munching-policy-use-full-token-image"),
        label: "Portrait Image for Token",
        hint: "Use portrait image for token rather than token image (i.e. full art).",
        enabled: !artDisabled,
      },
      {
        name: "munching-policy-use-token-avatar-image",
        isChecked: utils.getSetting<boolean>("munching-policy-use-token-avatar-image"),
        label: "Token for Portrait Image",
        hint: "Use token image for portrait rather than the portrait image (i.e. close up).",
        enabled: !artDisabled,
      },
      {
        name: "munching-policy-use-srd-monster-images",
        isChecked: utils.getSetting<boolean>("munching-policy-use-srd-monster-images"),
        label: "Use SRD images?",
        hint: "Use images from the SRD compendiums.",
        enabled: !artDisabled,
      },
      {
        name: "munching-policy-update-images",
        isChecked: utils.getSetting<boolean>("munching-policy-update-images"),
        label: "[CAUTION] Update Monster images on existing npcs?",
        hint: "Update Monster images on existing npcs? (This will dramatically slow down re-munching).",
        enabled: !artDisabled,
      },
      {
        name: "munching-policy-download-images",
        isChecked: utils.getSetting<boolean>("munching-policy-download-images"),
        label: "Download D&D Beyond monster images?",
        hint: "Download D&D Beyond monster images (takes longer and needs space). Otherwise uses DDB CDN images. (Token images are always downloaded).",
        enabled: !artDisabled,
      },
      {
        name: "munching-policy-remote-images",
        isChecked: utils.getSetting<boolean>("munching-policy-remote-images"),
        label: "Use D&D Beyond remote images?",
        hint: "Use D&D Beyond remote monster images (a lot quicker). (Token images are always downloaded).",
        enabled: !artDisabled,
      },
      {
        name: "munching-policy-monster-wildcard",
        label: "Wildcard images and folder per monster name?",
        hint: "Creates a folder for each monster and set the path to use wildcard images from that folder, as well as setting the tokens wildcard image. If using tokenize option below, only the tokenized image will be placed in the monster folder, the untokenized artwork will be kept at the level higher.",
        isChecked: utils.getSetting<boolean>("munching-policy-monster-wildcard"),
        enabled: !artDisabled,
      },
      {
        name: "munching-policy-monster-tokenize",
        isChecked: utils.getSetting<boolean>("munching-policy-monster-tokenize"),
        label: "Auto-Tokenize monsters?",
        hint: "Adds a token ring using the Tokenizer or Tokenizer 2 module.",
        enabled: tokenizerReady && !artDisabled,
      },
    ];

    const homebrewMonsterConfig = includeHomebrew
      ? [
        {
          name: "munching-policy-monster-homebrew",
          isChecked: utils.getSetting<boolean>("munching-policy-monster-homebrew") && !sourcesSelected,
          label: "Include Homebrew Monsters?",
          hint: homebrewDescription,
          enabled: tiers.homebrew && !sourcesSelected,
        },
        {
          name: "munching-policy-monster-homebrew-only",
          isChecked: utils.getSetting<boolean>("munching-policy-monster-homebrew-only") && !sourcesSelected,
          label: "Homebrew monsters only?",
          hint: "Only imports homebrew monsters.",
          enabled: tiers.homebrew && !sourcesSelected,
        },

      ]
      : [];

    const filterMonsterConfig = [
      {
        name: "munching-policy-monster-exact-match",
        isChecked: utils.getSetting<boolean>("munching-policy-monster-exact-match"),
        label: "Exact name match?",
        hint: "Matches the monster name exactly, otherwise will match on similar names.",
        enabled: tiers.homebrew,
      },
    ];

    const filterSpellConfig = [
      {
        name: "munching-policy-spell-exact-match",
        isChecked: utils.getSetting<boolean>("munching-policy-spell-exact-match"),
        label: "Exact name match?",
        hint: "Matches the spell name exactly, otherwise will match on similar names.",
        enabled: tiers.homebrew,
      },
    ];

    const filterItemConfig = [
      {
        name: "munching-policy-item-exact-match",
        isChecked: utils.getSetting<boolean>("munching-policy-item-exact-match"),
        label: "Exact name match?",
        hint: "Matches the item name exactly, otherwise will match on similar names.",
        enabled: tiers.homebrew,
      },
    ];

    const genericConfig = [
      {
        name: "munching-policy-update-existing",
        isChecked: utils.getSetting<boolean>("munching-policy-update-existing"),
        label: "Update existing things?",
        hint: "If not checked will only add new things to the compendiums, if checked will also update existing things.",
        enabled: true,
      },
      {
        name: "munching-policy-delete-during-update",
        isChecked: utils.getSetting<boolean>("munching-policy-delete-during-update"),
        label: "Faster updates?",
        hint: "Will delete items during updates, so they can be re-imported.",
        enabled: true,
      },
      {
        name: "munching-policy-use-inbuilt-icons",
        isChecked: utils.getSetting<boolean>("munching-policy-use-inbuilt-icons"),
        label: "Use inbuilt icons?",
        hint: "Use icons from the inbuilt dictionary. (High coverage, recommended, fast).",
        enabled: true,
      },
      {
        name: "munching-policy-use-srd-icons",
        isChecked: utils.getSetting<boolean>("munching-policy-use-srd-icons"),
        label: "Use SRD icons?",
        hint: "Use icons from the SRD compendiums.",
        enabled: true,
      },
      MuncherSettings.catIntegrationConfig("the imported documents"),
      // {
      //   name: "use-srd",
      //   isChecked: utils.getSetting<boolean>("munching-policy-use-srd"),
      //   description:
      //     "[CAUTION] Use SRD compendium things instead of importing. This is not recommended, and may break adventure munching functionality.",
      //   enabled: true,
      // },
      {
        name: "munching-policy-legacy-postfix",
        isChecked: utils.getSetting<boolean>("munching-policy-legacy-postfix"),
        label: "Legacy postfix?",
        hint: "Append (Legacy) to Legacy names? These are replaced by newer versions e.g. in Monsters of the Multiverse, 2024 PHB.",
        enabled: true,
      },
      getActivitySnippetSetting(),
    ];

    const sourceConfig = [
      {
        name: "munching-policy-use-source-filter",
        isChecked: enableSources,
        label: "Use source filter?",
        hint: "Restrict import to specific source book(s)? (DDB sets this as the <i>first</i> book a monster appears in).",
        enabled: true,
      },
    ];

    const worldUpdateConfig = [
      {
        name: "munching-policy-update-world-monster-update-images",
        isChecked: utils.getSetting<boolean>("munching-policy-update-world-monster-update-images"),
        label: "Update Monster images?",
        hint: "",
        enabled: true,
      },
      {
        name: "munching-policy-update-world-monster-retain-biography",
        isChecked: utils.getSetting<boolean>("munching-policy-update-world-monster-retain-biography"),
        label: "Retain existing biography?",
        hint: "",
        enabled: true,
      },
    ];

    const includedCategories = MuncherSettings.getIncludedCategoriesLookup();
    const excludedCategories = MuncherSettings.getExcludedCategoriesLookup();
    const includedCategoryBooks = MuncherSettings.getIncludedCategoryBookMapping();
    const bookSources = MuncherSettings.getSourcesLookups();

    const selectedSources = MuncherSettings.getSourcesLookups().map((source) => ({
      id: source.id,
      label: source.label,
      acronym: source.acronym,
      selected: source.selected ? "selected" : "",
    }));

    const monsterTypes = MuncherSettings.getMonsterTypeLookups();

    const adventureOptions = [
      {
        name: "adventure-policy-all-scenes",
        isChecked: utils.getSetting<boolean>("adventure-policy-all-scenes"),
        label: "Import all scenes?",
        hint: "If unchecked will allow scene selections",
        enabled: true,
      },
      {
        name: "adventure-policy-all-actors-into-world",
        isChecked: utils.getSetting<boolean>("adventure-policy-all-actors-into-world"),
        label: "Import all monsters in adventure to world?",
        hint: "If unchecked, will only import monsters placed on scenes.",
        enabled: tiers.supporter,
      },
      {
        name: "adventure-policy-journal-world-actors",
        isChecked: utils.getSetting<boolean>("adventure-policy-journal-world-actors"),
        label: "Link journals to world actors?",
        hint: "If unchecked, will link to compendium actors.",
        enabled: true,
      },
      {
        name: "adventure-policy-add-to-compendiums",
        isChecked: utils.getSetting<boolean>("adventure-policy-add-to-compendiums"),
        label: "Add Journals and Tables to Compendiums?",
        hint: "If checked will add adventure journals into the DDB Journals/Tables compendium.",
        enabled: true,
      },
      {
        name: "adventure-policy-import-to-adventure-compendium",
        isChecked: utils.getSetting<boolean>("adventure-policy-import-to-adventure-compendium"),
        label: "Add Adventure to DDB Adventures Compendium?",
        hint: "If checked will add the imported adventure to the Adventures Compendium. This will not leave the adventure playable in this world. If the system or Foundry is updated, this maybe left unusable. This my leave elements remaining in the world. <i>This is not recommended if you wish to play adventures in this world.</i>",
        enabled: true,
      },
      {
        name: "adventure-policy-use2024-monsters",
        isChecked: utils.getSetting<boolean>("adventure-policy-use2024-monsters"),
        label: "Replace legacy monsters with latest versions? (Patreon only)",
        hint: "If checked will replace legacy monsters with the latest versions from the 2024 rules. If you don't have access to these monsters, this may leave you with unlinked or missing tokens.",
        enabled: tiers.supporter,
      },
    ];

    if (!tiers.supporter) {
      game.settings.set(SETTINGS.MODULE_ID, "adventure-policy-all-actors-into-world", false);
      game.settings.set(SETTINGS.MODULE_ID, "adventure-policy-use2024-monsters", false);
    }

    const characterMunch = (tiers.god || tiers.undying || tiers.experimentalMid) && cobalt;

    const resultData = {
      characterMunch,
      adventureOptions,
      bookSources,
      cobalt,
      genericConfig,
      sourceConfig,
      selectedSources,
      monsterTypes,
      includedCategories,
      excludedCategories,
      includedCategoryBooks,
      showSourceBookCovers: utils.getSetting<boolean>("muncher-show-source-book-covers"),
      basicMonsterConfig,
      filterMonsterConfig,
      filterSpellConfig,
      filterItemConfig,
      artMonsterConfig,
      homebrewMonsterConfig,
      spellConfig,
      itemConfig,
      worldUpdateConfig,
      beta: betaKey && cobalt,
      tiers,
      compendiumFolderMonsterStyles,
      compendiumFolderItemStyles,
      compendiumFolderSpellStyles,
      monsterSpellVersionChoices: MuncherSettings.getSettingChoiceLookups("munching-policy-force-spell-version"),
      contentRulesChoices: MuncherSettings.getContentRulesChoices(),
      characterRulesChoices: MuncherSettings.getCharacterRulesChoices(),
      sourcesSelected,
      sourceDescription,
      enableSources,
      version: CONFIG.DDBI.version ?? "",
      campaignId,
      isCampaign,
    };

    return resultData;
  },

  getEncounterSettings: (): IEncounterSettings => {
    const encounterConfig: ISettingsPolicyExpandedItem[] = [
      {
        name: "encounter-import-policy-missing-characters",
        isChecked: utils.getSetting<boolean>("encounter-import-policy-missing-characters"),
        enabled: true,
        hint: "",
        label: "Import missing characters?",
      },
      {
        name: "encounter-import-policy-missing-monsters",
        isChecked: utils.getSetting<boolean>("encounter-import-policy-missing-monsters"),
        enabled: true,
        hint: "",
        label: "Import missing monsters?",
      },
      {
        name: "encounter-import-policy-create-journal",
        isChecked: utils.getSetting<boolean>("encounter-import-policy-create-journal"),
        enabled: true,
        hint: "",
        label: "Create encounter journal entry?",
      },
      {
        name: "encounter-import-policy-use-ddb-save",
        isChecked: utils.getSetting<boolean>("encounter-import-policy-use-ddb-save"),
        enabled: false,
        hint: "HP for monsters and initiative for all",
        label: "Use save information from Encounter?",
      },
      {
        name: "encounter-import-policy-create-scene",
        isChecked: utils.getSetting<boolean>("encounter-import-policy-create-scene"),
        enabled: true,
        hint: "Also adds available characters and NPC's",
        label: "Create/update a scene?",
      },
      {
        name: "encounter-import-policy-existing-scene",
        isChecked: utils.getSetting<boolean>("encounter-import-policy-existing-scene"),
        enabled: true,
        hint: "",
        label: "Use an existing scene?",
      },
    ];

    const scenes = game.scenes.filter((scene) => !foundry.utils.hasProperty(scene, "flags.ddbimporter.encounters"))
      .map((scene) => {
        const folderName = scene.folder ? `[${scene.folder.name}] ` : "";
        const s = {
          name: `${folderName}${scene.name}`,
          id: scene.id,
        };
        return s;
      })
      .sort((a, b) => a.name.localeCompare(b.name));

    const encounterSettings = {
      encounterConfig,
      scenes,
      sceneImg: DICTIONARY.encounters.SCENE_IMG,
      createSceneSelect: utils.getSetting<boolean>("encounter-import-policy-create-scene"),
      existingSceneSelect: utils.getSetting<boolean>("encounter-import-policy-existing-scene"),
    };

    return encounterSettings;
  },

  getSourcesLookups: (overrideSelected = null as (string | number)[] | null): IIdLabelBoolAcronymLookup[] => {
    const selected = (overrideSelected ?? DDBSources.getSelectedSourceIds()).map((id) => parseInt(String(id)));
    const selections = DDBSources.getDisplaySources()
      .map((source) => {
        const details = {
          id: source.id,
          acronym: source.name,
          label: source.description,
          selected: selected.includes(source.id),
        };
        return details;
      });

    return selections.sort((a, b) => {
      return (a.label > b.label) ? 1 : ((b.label > a.label) ? -1 : 0);
    });
  },

  getMonsterTypeLookups: (): IIdLabelSelectedLookup[] => {
    const chosenMonsterTypeIds = DDBSources.getSelectedMonsterTypeIds();
    const monsterTypes = CONFIG.DDB.monsterTypes;

    const monsterTypeSelections = monsterTypes.map((type) => {
      return {
        id: type.id,
        selected: chosenMonsterTypeIds.includes(type.id) ? "selected" : "",
        label: type.name,
      };
    });
    return monsterTypeSelections.sort((a, b) => {
      return (a.label > b.label) ? 1 : ((b.label > a.label) ? -1 : 0);
    });
  },

  getExcludedCategoriesLookup: (): IIdLabelSelectedLookup[] => {
    const excludedCatIds = DDBSources.getExcludedCategoryIds();
    const availableCats = DDBSources.getDisplaySourceCategories();

    const excludedCategories = availableCats.map((cat) => {
      return {
        id: cat.id,
        selected: excludedCatIds.includes(cat.id) ? "selected" : "",
        label: cat.name,
      };
    });
    return excludedCategories.sort((a, b) => {
      return (a.label > b.label) ? 1 : ((b.label > a.label) ? -1 : 0);
    });
  },

  getIncludedCategoriesLookup: (): IIdLabelSelectedLookup[] => {
    const includedCatIds = DDBSources.getIncludedCategoryIds();
    const availableCats = DDBSources.getDisplaySourceCategories();

    const includedCategories = availableCats.map((cat) => {
      const doc = utils.htmlToDoc(cat.description ?? "");
      doc.querySelectorAll("span").forEach((el) => el.removeAttribute("style"));
      return {
        id: cat.id,
        selected: includedCatIds.includes(cat.id) ? "selected" : "",
        label: cat.name,
        description: doc.body.innerHTML,
      };
    });
    return includedCategories.sort((a, b) => {
      return (a.label > b.label) ? 1 : ((b.label > a.label) ? -1 : 0);
    });
  },

  /**
   * The released books enabled by the included source categories. This intentionally ignores the
   * deprecated per-book filter: the summary describes the category selection immediately above it.
   * An included category with no released books is kept, with an empty book list, so that the
   * summary always accounts for every category selected above rather than silently dropping one.
   */
  getIncludedCategoryBookMapping: (): IMuncherSourceCategoryBooks[] => {
    const includedCategoryIds = new Set(DDBSources.getIncludedCategoryIds());
    return DDBSources.getDisplaySourceCategories()
      .filter((category) => includedCategoryIds.has(category.id))
      .map((category) => {
        const books = DDBSources.getBooksInCategories([category.id])
          .filter((book) => book.isReleased)
          .map((book) => ({
            id: book.id,
            code: book.name,
            name: DDBSources.getBookDisplayName(book),
            avatarURL: DDBSources.getSourceCoverURL(book),
          }))
          .sort((a, b) => a.name.localeCompare(b.name));
        return {
          id: category.id,
          name: category.name,
          books,
        };
      })
      .sort((a, b) => a.name.localeCompare(b.name));
  },

  /**
   * The source selection an import will actually run with: the included categories, narrowed by
   * the deprecated per-book filter when that filter names at least one book inside them. This
   * calls the same helper the import paths do, so the preview cannot drift from what is sent to
   * the proxy - unlike getIncludedCategoryBookMapping, which describes the category picker alone.
   * @param {object} [options]
   * @param {T5eRulesVersion | null} [options.rules] the rules version the import is limited to, which
   *   drops the other ruleset's books since the import discards their content; null lists them all
   * @returns {IMuncherEffectiveSources} the selection
   */
  getEffectiveSourceSelection: (
    { rules = null }: { rules?: T5eRulesVersion | null } = {},
  ): IMuncherEffectiveSources => {
    const bookFilter = DDBSources.getBookFilter();
    const categoriesById = new Map(CONFIG.DDB.sourceCategories.map((category) => [category.id, category]));
    const booksById = new Map(CONFIG.DDB.sources.map((book) => [book.id, book]));

    const categories = DDBSources.getChosenCategoriesAndBooks()
      .map((entry) => ({
        id: entry.categoryId,
        name: categoriesById.get(entry.categoryId)?.name ?? `Category ${entry.categoryId}`,
        books: entry.sourceIds
          .map((sourceId) => booksById.get(sourceId))
          // unreleased books are part of the request but can never come back with content, so
          // listing them would only pad the preview with books that import nothing
          .filter((book): book is IDDBConfigSource => book !== undefined && book.isReleased
            && DDBSources.bookMatchesMunchRules(book.id, rules))
          .map((book) => ({ id: book.id, code: book.name, name: DDBSources.getBookDisplayName(book) }))
          .sort((a, b) => a.name.localeCompare(b.name)),
      }))
      .filter((category) => category.books.length > 0)
      .sort((a, b) => a.name.localeCompare(b.name));

    return {
      categories,
      rules,
      bookCount: categories.reduce((count, category) => count + category.books.length, 0),
      bookFilterActive: bookFilter.enabled && bookFilter.effective.length > 0,
      ignoredBooks: bookFilter.ignored
        .map((sourceId) => {
          const book = booksById.get(sourceId);
          return book ? book.description || book.name : `book ${sourceId}`;
        })
        .sort((a, b) => a.localeCompare(b)),
    };
  },

  updateMuncherSettings: async (event: Event) => {
    const target = event.target as HTMLInputElement;
    const selection = target.dataset.section;
    const checked = target.checked;
    logger.debug(`Updating ${selection} to ${checked}`);
    if (selection === MuncherSettings.CAT_INTEGRATION_SECTION) {
      await MuncherSettings.setCatIntegration(checked);
      return;
    }

    await game.settings.set(SETTINGS.MODULE_ID, selection as any, checked);

    switch (selection) {
      case "enable-ddb-dice": {
        // the dice library starts (or not) at init
        await foundry.applications.settings.SettingsConfig.reloadConfirm({ world: true });
        break;
      }
      case "encounter-import-policy-create-scene": {
        await game.settings.set(SETTINGS.MODULE_ID, "encounter-import-policy-existing-scene", false);
        if (checked) $("#encounter-scene-select").prop("disabled", true);
        $("#encounter-import-policy-existing-scene").prop("checked", false);
        break;
      }
      case "encounter-import-policy-existing-scene": {
        await game.settings.set(SETTINGS.MODULE_ID, "encounter-import-policy-create-scene", false);
        if (checked) $("#encounter-scene-img-select").prop("disabled", true);
        $("#encounter-import-policy-create-scene").prop("checked", false);
        break;
      }
      case "munching-policy-monster-homebrew": {
        if (!checked) {
          await game.settings.set(SETTINGS.MODULE_ID, "munching-policy-monster-homebrew-only", false);
          $("#munching-policy-monster-homebrew-only").prop("checked", false);
        }
        break;
      }
      case "munching-policy-monster-homebrew-only": {
        if (checked) {
          await game.settings.set(SETTINGS.MODULE_ID, "munching-policy-monster-homebrew", true);
          $("#munching-policy-monster-homebrew").prop("checked", true);
        }
        break;
      }
      case "munching-policy-spell-homebrew": {
        if (!checked) {
          await game.settings.set(SETTINGS.MODULE_ID, "munching-policy-spell-homebrew-only", false);
          $("#munching-policy-spell-homebrew-only").prop("checked", false);
        }
        break;
      }
      case "munching-policy-spell-homebrew-only": {
        if (checked) {
          await game.settings.set(SETTINGS.MODULE_ID, "munching-policy-spell-homebrew", true);
          $("#munching-policy-spell-homebrew").prop("checked", true);
        }
        break;
      }
      case "munching-policy-item-homebrew": {
        if (!checked) {
          await game.settings.set(SETTINGS.MODULE_ID, "munching-policy-item-homebrew-only", false);
          $("#munching-policy-item-homebrew-only").prop("checked", false);
        }
        break;
      }
      case "munching-policy-item-homebrew-only": {
        if (checked) {
          await game.settings.set(SETTINGS.MODULE_ID, "munching-policy-item-homebrew", true);
          $("#munching-policy-item-homebrew").prop("checked", true);
        }
        break;
      }
      case "munching-policy-remote-images": {
        if (checked) {
          await game.settings.set(SETTINGS.MODULE_ID, "munching-policy-download-images", false);
          $("#munching-generic-policy-download-images").prop("checked", false);
        }
        break;
      }
      case "munching-policy-download-images": {
        if (checked) {
          await game.settings.set(SETTINGS.MODULE_ID, "munching-policy-remote-images", false);
          $("#munching-generic-policy-remote-images").prop("checked", false);
        }
        break;
      }
      case "munching-policy-use-source-filter": {
        $("#munch-source-div").toggleClass("ddbimporter-hidden");
        break;
      }
      case "munching-policy-monster-wildcard": {
        if (checked) {
          await game.settings.set(SETTINGS.MODULE_ID, "use-deep-file-paths", true);
        }
        break;
      }
      case "munching-policy-disable-monster-art": {
        for (const setting of Object.keys(SETTINGS.DEFAULT_SETTINGS.READY.MUNCHER.MUNCH_ART)) {
          $(`#${setting}`).prop("disabled", checked);
        }
        break;
      }
      case "munching-policy-character-only-homebrew": {
        if (checked) {
          await game.settings.set(SETTINGS.MODULE_ID, "munching-policy-character-fetch-homebrew", true);
          $("#munching-policy-character-homebrew").prop("checked", true);
        }
        break;
      }
      case "munching-policy-character-fetch-homebrew": {
        if (!checked) {
          await game.settings.set(SETTINGS.MODULE_ID, "munching-policy-character-only-homebrew", false);
          $("#munching-policy-character-only-homebrew").prop("checked", false);
        }
        break;
      }
      // no default
    }
  },

  getEnhancementSettings: () => {
    const enhancementConfig: ISettingsPolicyExpandedItem[] = [
      {
        name: "allow-moon-druid-wildshape-enhancer",
        isChecked: utils.getSetting<boolean>("allow-moon-druid-wildshape-enhancer"),
        enabled: true,
        hint: "Applies Improved Circle Forms and BLight Shape effects when wildshaped",
        label: "Allow Moon Druid Wildshape Enhancer?",
      },
      {
        name: "allow-arcane-ward-enhancer",
        isChecked: utils.getSetting<boolean>("allow-arcane-ward-enhancer"),
        enabled: true,
        hint: "Removes damage from Arcane Ward when the caster takes damage, automates ward HP tracking",
        label: "Allow Arcane Ward Automation?",
      },
      {
        name: "allow-mighty-summoner-enhancer",
        isChecked: utils.getSetting<boolean>("allow-mighty-summoner-enhancer"),
        enabled: true,
        hint: "Enhances summoned creatures with additional HP",
        label: "Allow Mighty Summoner Enhancer?",
      },
      {
        name: "allow-warding-bond-enhancer",
        isChecked: utils.getSetting<boolean>("allow-warding-bond-enhancer"),
        enabled: true,
        hint: "Automates Warding Bond damage sharing and tracking",
        label: "Allow Warding Bond Automation?",
      },
      {
        name: "allow-antimagic-susceptibility-enhancer",
        isChecked: utils.getSetting<boolean>("allow-antimagic-susceptibility-enhancer"),
        enabled: true,
        hint: "On dnd5e 6.1 and later, a creature with Antimagic Susceptibility is Incapacitated while inside an antimagic area (Antimagic Field, Antimagic Cone), and recovers when it leaves. Needs an active GM.",
        label: "Allow Antimagic Susceptibility Automation?",
      },
      {
        name: "allow-divine-power-recovery-enhancer",
        isChecked: utils.getSetting<boolean>("allow-divine-power-recovery-enhancer"),
        enabled: true,
        hint: "Resets Divine Power uses on summoned Vestige Companions when a Vestige Patron warlock finishes a Short or Long Rest",
        label: "Allow Vestige Divine Power Recovery?",
      },
      {
        name: "allow-rider-enchantment-link-enhancer",
        isChecked: utils.getSetting<boolean>("allow-rider-enchantment-link-enhancer"),
        enabled: true,
        hint: "When an activity granted by an enchantment enchants another item (Alter Self's Natural Weapons on an Unarmed Strike), removes that enchantment when the granting one ends. Needs an active GM.",
        label: "Remove Enchantments Applied by Enchantment-Granted Activities?",
      },
      {
        name: "allow-cast-level-rider-enhancer",
        isChecked: utils.getSetting<boolean>("allow-cast-level-rider-enhancer"),
        enabled: true,
        hint: "When Battle Familiar's Empower Familiar is cast, applies the spell level effect to the targeted familiar so the transformation gets the right Temporary Hit Points, AC and Rend damage. Target the familiar when casting; needs an active GM for familiars you do not own.",
        label: "Apply Spell Level Effects to Targets When Casting?",
      },
      {
        name: "add-ddb-macro-region-behaviors",
        isChecked: utils.getSetting<boolean>("add-ddb-macro-region-behaviors"),
        enabled: true,
        hint: "Add DDB Importer region triggers to spells and features (Moonbeam, Spike Growth, Stench...). Re-import to add or remove them. Existing regions keep running when this option is off. Requires Enable DDB Importer Region Automation in Configure Settings; disable that setting to stop all DDB region triggers.",
        label: "Add Region Triggers for Damage/Saves on Entry or per Turn?",
      },
      {
        name: "enable-ddb-dice",
        isChecked: utils.getSetting<boolean>("enable-ddb-dice"),
        enabled: true,
        hint: "Roll your downloaded D&amp;D Beyond dice sets in Dice So Nice or Polyhedron (the muncher's Dice tab). Off, DDB Importer makes no changes to either at all.",
        label: "Enable D&amp;D Beyond Dice in Dice So Nice and Polyhedron?",
      },
      {
        name: "enable-region-expiry-cleanup",
        isChecked: utils.getSetting<boolean>("enable-region-expiry-cleanup"),
        enabled: true,
        hint: "When a spell or feature effect expires, is deleted, or its concentration ends, prompt the GM to remove the area template it placed. Works around the 5e system leaving templates behind when their governing effect ends.",
        label: "Prompt to Remove Expired Area Templates?",
      },
    ];

    return enhancementConfig;
  },

  async getCharacterMuncherSettings(app?: { subClassMap?: Record<number, any[]>; characterId?: string | null }) {
    const tier = PatreonHelper.getPatreonTier();
    const tiers = PatreonHelper.calculateAccessMatrix(tier);
    const disableUse = !tiers.experimentalMid;

    const muleURL = utils.getSetting<string>("munching-policy-character-url");
    const rulesVersion = DDBSources.getCharacterRulesVersion();
    const otherRulesVersion = rulesVersion === "2024" ? "2014" : "2024";

    const allowHomebrew = utils.getSetting<boolean>("munching-policy-character-fetch-homebrew");
    const onlyHomebrew = utils.getSetting<boolean>("munching-policy-character-only-homebrew");

    const result: {
      selectedClasses: any[];
      subclassSelection: any[];
      selectedSpecies: { id: string; label: string; selected: string }[];
      rulesVersion: T5eRulesVersion;
      otherRulesVersion: T5eRulesVersion;
      classFilterEnabled: boolean;
      muleURL: string;
      classMunchEnabled: boolean;
      speciesFilterEnabled: boolean;
      speciesMunchEnabled: boolean;
    } = {
      selectedClasses: [],
      subclassSelection: [],
      selectedSpecies: [],
      rulesVersion,
      otherRulesVersion,
      classFilterEnabled: !disableUse,
      muleURL,
      classMunchEnabled: false,
      speciesFilterEnabled: !disableUse,
      speciesMunchEnabled: !disableUse,
    };

    if (disableUse) return result;

    const chosenSourceIds = DDBSources.getChosenSourceIdSet();
    const klassInChosenSources = (klass: any) =>
      klass.sources.some((s: any) => chosenSourceIds.has(s.sourceId));

    // every class, not only the chosen books', so a 2014 class is matched against all the 2024 classes;
    // the same (memoised) list the offered-class filter reads
    const classes = (await DDBMuleHandler.getList<IDDBMuleClassDefinition>("class", []))
      .filter((klass) => klassInChosenSources(klass));
    // 2014 classes with no 2024 version are offered in the 2024 list too, marked "(2014)"
    const { isOffered: isClassOffered, legacyOnlyClassIds } = await DDBMuleHandler.getOfferedClassFilter(rulesVersion);
    const classDisplayName = (klass: IDDBMuleClassDefinition) =>
      (legacyOnlyClassIds.has(klass.id) ? `${klass.name} (2014)` : klass.name);
    const selectedClassIds = utils.getSetting<number[]>("munching-policy-character-classes")
      .map((id) => parseInt(String(id)));
    const subclassSelections = utils.getSetting<Record<string, number[]>>("munching-policy-character-subclasses") ?? {};

    const dontGrabExisting = utils.getSetting<boolean>("munching-policy-character-dont-grab-existing");
    const classVersion = (klass: IDDBMuleClassDefinition): T5eRulesVersion =>
      (DDBSources.definitionIs2014(klass) ? "2014" : "2024");

    // a 2014-only class in the 2024 list imports its subclasses as 2014, so dedupe against those
    const existingSubclassIdsByVersion: Partial<Record<T5eRulesVersion, Set<number>>> = {};
    const existingSubclassIdsFor = async (klass: IDDBMuleClassDefinition): Promise<Set<number>> => {
      if (!dontGrabExisting) return new Set<number>();
      const version = classVersion(klass);
      existingSubclassIdsByVersion[version] ??= await DDBMuleHandler.getExistingSubclassIds(version);
      return existingSubclassIdsByVersion[version];
    };

    result.selectedClasses = classes
      .filter((klass) => isClassOffered(klass))
      .map((klass) => {
        const sourceId = klass.sources.find((s: any) => s.sourceType === 1)?.sourceId;
        const source = CONFIG.DDB.sources.find((s: any) => s.id === sourceId);
        const label = `${classDisplayName(klass)} (${source ? source.name : "Unknown Source"})`;
        return {
          id: klass.id,
          label,
          selected: selectedClassIds.includes(klass.id) ? "selected" : "",
        };
      })
      .sort((a: any, b: any) => ((a.label > b.label) ? 1 : ((b.label > a.label) ? -1 : 0)));

    // fetched through the session memo on every render (keyed on account and campaign), never
    // reused from the app's last render, and with the mule character's campaign as the munch uses
    const subClassMap: Record<number, any[]> = {};
    const campaignId = await DDBMuleHandler.getMuleCampaignId(app?.characterId);

    const relevantClasses = selectedClassIds
      .map((classId) => classes.find((c) => c.id === classId))
      .filter((klass): klass is IDDBMuleClassDefinition => !!klass)
      .filter((klass) => isClassOffered(klass));

    await Promise.all(
      relevantClasses.map(async (klass) => {
        try {
          subClassMap[klass.id] = await DDBMuleHandler.getSubclassesCached({
            className: klass.name,
            classId: klass.id,
            rulesVersion: classVersion(klass),
            includeHomebrew: true,
            campaignId,
          });
        } catch (err) {
          // left out of the map, so the next render asks again rather than showing none
          logger.error(`Failed fetching subclasses for ${klass.name}`, err);
        }
      }),
    );

    const subclassSelection: any[] = [];
    for (const klass of relevantClasses) {
      const classId = klass.id;
      const existingSubclassIds = await existingSubclassIdsFor(klass);
      const selectedSubIds = (subclassSelections[String(classId)] ?? []).map((id) => parseInt(String(id)));
      const subclasses = (subClassMap[classId] ?? [])
        .filter((sc: any) => {
          if (onlyHomebrew) return sc.isHomebrew;
          if (sc.isHomebrew) return allowHomebrew;
          return DDBSources.isDefinitionInSourceIds(sc, chosenSourceIds);
        })
        .filter((sc: any) => !(dontGrabExisting && existingSubclassIds.has(parseInt(sc.id))))
        .map((sc: any) => ({
          id: sc.id,
          label: sc.isHomebrew ? `${sc.name} (Homebrew)` : sc.name,
          selected: selectedSubIds.includes(parseInt(sc.id)) ? "selected" : "",
        }))
        .sort((a: any, b: any) => ((a.label > b.label) ? 1 : ((b.label > a.label) ? -1 : 0)));
      // subclass-level dedupe: a class whose subclasses are all already present keeps its row, shown
      // disabled, so the picker does not silently vanish and look broken
      const allImported = dontGrabExisting && subclasses.length === 0;
      subclassSelection.push({
        classId,
        className: classDisplayName(klass),
        subclasses,
        allSelected: !allImported && selectedSubIds.length === 0,
        allImported,
      });
    }
    if (app) app.subClassMap = subClassMap;
    result.subclassSelection = subclassSelection;
    result.classMunchEnabled = relevantClasses.length > 0;

    // Species selection (no sub-entities; empty selection = munch all)
    const species = await DDBMuleHandler.getList<IDDBMuleSpeciesDefinition>("species", null);
    const selectedSpeciesKeys = utils.getSetting<string[]>("munching-policy-character-species");
    const existingSpeciesKeys = dontGrabExisting
      ? await DDBMuleHandler.getExistingSpeciesKeys(rulesVersion, species)
      : new Set<string>();
    result.selectedSpecies = species
      .filter((sp) => speciesRulesVersion(sp) === rulesVersion)
      .filter((sp) => {
        if (onlyHomebrew) return sp.isHomebrew;
        if (sp.isHomebrew) return allowHomebrew;
        return sp.sources.some((s) => chosenSourceIds.has(s.sourceId));
      })
      .filter((sp) => speciesKey(sp) !== null)
      .filter((sp) => !(dontGrabExisting && existingSpeciesKeys.has(speciesKey(sp)!)))
      .map((sp) => {
        const sourceId = sp.sources.find((s) => s.sourceType === 1)?.sourceId;
        const source = CONFIG.DDB.sources.find((s: any) => s.id === sourceId);
        const label = sp.isHomebrew
          ? `${sp.fullName} (Homebrew)`
          : `${sp.fullName} (${source ? source.name : "Unknown Source"})`;
        return {
          id: speciesKey(sp)!,
          label,
          selected: selectedSpeciesKeys.includes(speciesKey(sp)!) ? "selected" : "",
        };
      })
      .sort((a: any, b: any) => ((a.label > b.label) ? 1 : ((b.label > a.label) ? -1 : 0)));

    const catalogKeys = new Set(species.map(speciesKey));
    result.selectedSpecies.push(...selectedSpeciesKeys.filter((id) => !catalogKeys.has(id)).map((id) => ({
      id, label: `Unavailable species (${id})`, selected: "selected",
    })));

    return result;
  },
};

export default MuncherSettings;
