import {
  DDBEffectImporter,
  logger,
  utils,
  Iconizer,
  DDBItemImporter,
  FileHelper,
  FrameAnimator,
  FrameKeyframeRenderer,
  CompendiumHelper,
  DDBMacros,
  DDBRunContext,
  DDBToolProficiencies,
} from "../lib/_module";
import { DICTIONARY, SETTINGS } from "../config/_module";
import DDBCharacter, { IDDBCharacterDataStub } from "../parser/DDBCharacter";
import { DDBDataUtils } from "../parser/lib/_module";
import { abilityOverrideEffect } from "../effects/abilityOverrides";
import { createInfusedItems, linkSelectedEnchantments } from "../parser/character/infusions";
import { setConditions } from "../parser/character/conditions";
import MidiImportGuard from "./MidiImportGuard";
import PlayStateReview from "./PlayStateReview";
import DDBMunchRun from "../lib/DDBMunchRun";

interface IDDBCharacterImporter {
  actorId: string;
  ddbCharacter?: DDBCharacter | null;
  notifier?: NotifierV1;
  /** only the Character Manager's import button sets this; every other caller must never block on a dialog */
  interactive?: boolean;
}

/**
 * The item's retained activity selection, with remembered names forwarded to the activities that now
 * pair with the named ones (a fallback's choice to the cast replacing it).
 */
function forwardedActivitySelection(
  ddbItemFlags: IDDBImporterFlags | undefined, item: I5ePCItem, existingItem: I5ePCItem,
): boolean | string[] | undefined {
  const selection = DDBItemImporter.retainActivitySelection(ddbItemFlags, item);
  if (!Array.isArray(selection) || !("activities" in item.system) || !("activities" in existingItem.system)) return selection;
  return DDBItemImporter.forwardActivityNames(
    selection, Object.values(item.system.activities), Object.values(existingItem.system.activities),
  );
}

export default class DDBCharacterImporter {

  actor: TImporterActor;
  actorOriginal: I5ePCData;
  // set in the constructor when provided, otherwise assigned in importCharacter() before processing
  ddbCharacter!: DDBCharacter;
  notifier: (title: any, { message, isError }?: NotifierV1Props) => void;
  // assigned via getSettings() in the constructor
  settings!: {
    updatePolicyName: boolean;
    updatePolicyHP: boolean;
    updatePolicyHitDie: boolean;
    updatePolicyCurrency: boolean;
    updatePolicyBio: boolean;
    updatePolicyXP: boolean;
    updatePolicySpellUse: boolean;
    updatePolicyInspiration: boolean;
    updatePolicyLanguages: boolean;
    updatePolicyImage: boolean;
    activeEffectCopy: boolean;
    addCharacterEffects: boolean;
    ignoreNonDDBItems: boolean;
    useExistingCompendiumItems: boolean;
    useOverrideCompendiumItems: boolean;
    keepHPDamage: boolean;
    keepHPTemp: boolean;
    retainDefaults: IPlayStateRetainDefaults;
    reviewPlayState: boolean;
    midiConfig: any;
  };
  nonMatchedItemIds: string[];
  // ids of matched items whose Foundry spent uses were kept, checked against the new max once created
  retainedSpentIds = new Set<string>();
  // what was kept on each matched item, by its id, so a compendium replacement can carry it over
  retainedSpentStates = new Map<string, IRetainedSpentState>();
  // the live actor's prepared hit points before the import touched them
  originalHP: { value: number; max: number; temp: number } | null = null;
  // the live actor's prepared spell slots (left and maximum) before the import, by slot key
  originalSpellSlots: Record<string, IPlayStateSlot> = {};
  // choices from the play-state review, keyed as described in PlayStateReview; null when it did not run
  playStateDecisions: Record<string, boolean> | null = null;
  interactive: boolean;
  // the following are assigned at the start of processCharacterData() before any read
  result!: IDDBCharacterDataStub;
  effectBackup!: I5eEffectData[];
  importId!: string;
  // the GM user holding the Midi-QOL suspension for this import, see MidiImportGuard
  midiGuardHolder: string | null = null;

  /**
   * The imports running on this client, by actor id. Two overlapping imports of one actor both
   * delete and recreate its items under their kept ids, so the later create fails with "already
   * exists" and that import rolls back. The importer window can start a second one: reopening it
   * from the sheet renders a fresh, enabled Import button over the window that is still importing.
   */
  static RUNNING_IMPORTS = new Map<string, Promise<boolean>>();

  /** The import of this actor running on this client, if there is one. */
  static runningImport(actorId: string | null | undefined): Promise<boolean> | undefined {
    return actorId ? DDBCharacterImporter.RUNNING_IMPORTS.get(actorId) : undefined;
  }

  /**
   * Runs an import of the actor unless one is already running on this client, in which case it
   * warns and resolves false without touching the actor.
   */
  static async runExclusiveImport(
    actor: TImporterActor,
    notifier: ((title: any, props?: NotifierV1Props) => void) | undefined,
    run: () => Promise<boolean>,
  ): Promise<boolean> {
    // The actor itself is announced by characterProcessDataComplete; the run reports only the
    // compendium documents the import adds (features, spells and items written to DDB compendiums).
    const munch = () => DDBMunchRun.wrap("character", run, { includeWorld: false, isSuccess: (result) => result });
    const actorId = actor.id;
    if (!actorId) return munch();
    if (DDBCharacterImporter.RUNNING_IMPORTS.has(actorId)) {
      const message = `${actor.name} is already being imported, wait for that import to finish before starting another.`;
      logger.warn(message);
      ui.notifications?.warn(message);
      notifier?.(message, { isError: true });
      return false;
    }
    const running = munch();
    DDBCharacterImporter.RUNNING_IMPORTS.set(actorId, running);
    try {
      return await running;
    } finally {
      DDBCharacterImporter.RUNNING_IMPORTS.delete(actorId);
    }
  }

  constructor({ actorId, ddbCharacter = null, notifier, interactive = false }: IDDBCharacterImporter) {
    this.interactive = interactive;
    this.actor = game.actors.get(actorId) as TImporterActor;
    this.migrateMetadata();
    // I5ePCData is our own type definition
    this.actorOriginal = foundry.utils.duplicate(this.actor) as unknown as I5ePCData;
    logger.debug("Current Actor (Original):", this.actorOriginal);
    this.nonMatchedItemIds = [];
    this.getSettings();
    if (ddbCharacter) {
      this.ddbCharacter = ddbCharacter;
    }
    this.notifier = notifier ?? ((title, { message = false, isError = false } = {}) => {
      logger.info(title, { message, isError });
    });
  }

  migrateMetadata() {
    if (this.actor.flags?.ddbimporter?.dndbeyond) {
      const url = this.actor.flags.ddbimporter.dndbeyond.url;

      if (url && !this.actor.flags.ddbimporter.dndbeyond.characterId) {
        const characterId = DDBCharacter.getCharacterId(url);
        if (characterId) {
          this.actor.flags.ddbimporter.dndbeyond.characterId = characterId;
          this.actor.flags.ddbimporter.dndbeyond.url = url;
        } else {
          // clear the url, because it's malformed anyway
          this.actor.flags.ddbimporter.dndbeyond.url = null;
        }
      }
    }
  }


  static getCharacterUpdatePolicyTypes(invert = false) {
    let itemTypes = ["background", "race"];

    if (invert) {
      if (!utils.getSetting<boolean>("character-update-policy-class")) {
        itemTypes.push("class");
        itemTypes.push("subclass");
      }
      if (!utils.getSetting<boolean>("character-update-policy-feat")) itemTypes.push("feat");
      if (!utils.getSetting<boolean>("character-update-policy-weapon")) itemTypes.push("weapon");
      if (!utils.getSetting<boolean>("character-update-policy-equipment")) {
        itemTypes = itemTypes.concat(DICTIONARY.types.equipment);
      }
      if (!utils.getSetting<boolean>("character-update-policy-spell")) itemTypes.push("spell");
    } else {
      if (utils.getSetting<boolean>("character-update-policy-class")) {
        itemTypes.push("class");
        itemTypes.push("subclass");
      }
      if (utils.getSetting<boolean>("character-update-policy-feat")) itemTypes.push("feat");
      if (utils.getSetting<boolean>("character-update-policy-weapon")) itemTypes.push("weapon");
      if (utils.getSetting<boolean>("character-update-policy-equipment")) {
        itemTypes = itemTypes.concat(DICTIONARY.types.equipment);
      }
      if (utils.getSetting<boolean>("character-update-policy-spell")) itemTypes.push("spell");
    }
    return itemTypes;
  }


  /**
   * Filters the character items based on the user's selection in the settings.
   * The invert flag inverts the selection (i.e. instead of including the selected items, it excludes them)
   * @param {boolean} [invert=false] flag to invert the selection
   * @returns {object[]} the filtered array of items
   */
  filterItemsByUserSelection(invert = false) {
    let items: I5eItemData[] = [];
    const validItemTypes = DDBCharacterImporter.getCharacterUpdatePolicyTypes(invert);

    for (const section of ["classes", "race", "features", "actions", "inventory", "spells"]) {
      const newItems: I5eItemData[] = foundry.utils.getProperty(this.result, section) as I5eItemData[] || [];
      items = items.concat(newItems).filter((item) => validItemTypes.includes(item.type));
    }
    return items;
  }

  filterActorItemsByUserSelection(invert = false) {
    const validItemTypes = DDBCharacterImporter.getCharacterUpdatePolicyTypes(invert);

    const items = (this.actorOriginal.items ?? []).filter((item) => validItemTypes.includes(item.type));

    return items;
  }

  /**
   * Loops through a characters items and updates flags
   * @param {*} items
   */
  async copySupportedCharacterItemFlags(items: I5eItemData[]) {
    items.forEach((item) => {
      const originalItem = this.actorOriginal.items?.find(
        (originalItem) => item.name === originalItem.name && item.type === originalItem.type,
      );
      if (originalItem) {
        DDBItemImporter.copySupportedItemFlags(originalItem as unknown as Item.Implementation, item);
      }
    });
  }

  copyExistingJournalNotes() {
    if (!this.actorOriginal) return;
    const journalFields = [
      "notes1name",
      "notes2name",
      "notes3name",
      "notes4name",
      "notes1",
      "notes2",
      "notes3",
      "notes4",
      "notes",
    ];
    journalFields.forEach((field) => {
      const originalValue = foundry.utils.getProperty(this.actorOriginal, `system.details.${field}`);
      if (originalValue) {
        foundry.utils.setProperty(this.result.character, `system.details.${field}`, originalValue);
      }
    });
  }

  async copyCharacterItemEffects(items: TAll5eItemDocuments[]): Promise<TAll5eItemDocuments[]> {
    return new Promise((resolve) => {
      resolve(
        items.map((item) => {
          const originalItem = this.actorOriginal.items?.find((originalItem) =>
            item.name === originalItem.name
            && item.type === originalItem.type
            && item.flags?.ddbimporter?.id === originalItem.flags?.ddbimporter?.id,
          );
          if (originalItem) {
            if (!item.effects) item.effects = [];
            if (originalItem.effects) {
              logger.info(`Copying Effects for ${originalItem.name}`);
              item.effects = DDBCharacterImporter.mergeRetainedItemEffects(item.effects, originalItem.effects);
            }
          }
          return item;
        }),
      );
    });
  }

  /**
   * Merge the effects of an item's previous import into its freshly generated effects.
   *
   * The new item's activities, enchantment riders and region behaviors reference the generated
   * effect ids, so a retained effect takes over the id of the generated effect it replaces
   * (matched by name, in order) and those links keep resolving. The retained content wins, so a
   * user's edits survive the re-import, and so do any outdated changes it carries, apart from the
   * generated `requireMagic` gate, which it takes over. Generated effects with no retained
   * counterpart are kept, as something may link to them; a generated effect the user had deleted
   * therefore comes back.
   * @param {I5eEffectData[]} generated effects built by this import
   * @param {I5eEffectData[]} retained effects on the item before this import
   * @returns {I5eEffectData[]} the effects to create the item with
   */
  static mergeRetainedItemEffects(generated: I5eEffectData[], retained: I5eEffectData[]): I5eEffectData[] {
    const unmatchedGenerated = [...generated];
    const unmatchedRetained: I5eEffectData[] = [];
    const merged: I5eEffectData[] = [];

    for (const original of retained) {
      const effect = foundry.utils.deepClone(original);
      const index = unmatchedGenerated.findIndex((e) => e.name === effect.name);
      if (index === -1) {
        unmatchedRetained.push(effect);
        continue;
      }
      const [replaced] = unmatchedGenerated.splice(index, 1);
      if (replaced._id) effect._id = replaced._id;
      else delete effect._id;
      // whether the item's magic gates the effect follows the item, not the user's copy (magicEffectGate)
      if (replaced.flags?.ddbimporter?.requireMagic) foundry.utils.setProperty(effect, "flags.ddbimporter.requireMagic", true);
      else if (effect.flags?.ddbimporter) delete effect.flags.ddbimporter.requireMagic;
      merged.push(effect);
    }

    merged.push(...unmatchedGenerated);
    const usedIds = new Set(merged.map((e) => e._id).filter((id) => id));
    for (const effect of unmatchedRetained) {
      // an id taken by a generated effect gets a fresh one on create
      if (effect._id && usedIds.has(effect._id)) delete effect._id;
      else if (effect._id) usedIds.add(effect._id);
      merged.push(effect);
    }
    return merged;
  }

  /**
   * Compendium and override substitution rebuilds an item from the compendium document, which
   * only carries spent uses for non-inventory items and for activities flagged
   * retainActivityUseSpent. Copy over what restoreDDBMatchedFlags kept on the parsed item (from the
   * defaults, the item's flags or a review choice) so a swap does not reset it. The pairing is the
   * one removeItems uses to drop the parsed item in favour of the replacement.
   */
  static carryRetainedSpent(
    parsedItems: I5eItemData[], replacements: I5eItemData[], states: Map<string, IRetainedSpentState>,
  ) {
    if (states.size === 0) return;
    // The replacedId link names the exact item, so every linked replacement claims its item before
    // any name match is tried, and a linked item that kept nothing leaves its replacement alone. A
    // parsed item hands its state to one replacement only, so two same-name items never share one
    // item's spent uses.
    const claimed = new Set<string>();
    const candidates = () => parsedItems.filter((item) => item._id && states.has(item._id) && !claimed.has(item._id));
    const pairs: [I5eItemData, I5eItemData][] = [];
    const unlinked: I5eItemData[] = [];
    for (const replacement of replacements) {
      const linked = parsedItems.find((item) =>
        item._id && replacement.flags?.ddbimporter?.replacedId === item._id
        && item.flags?.ddbimporter?.overrideId === replacement.flags?.ddbimporter?.overrideId,
      );
      if (!linked) {
        unlinked.push(replacement);
        continue;
      }
      if (!states.has(linked._id!) || claimed.has(linked._id!)) continue;
      claimed.add(linked._id!);
      pairs.push([linked, replacement]);
    }
    for (const replacement of unlinked) {
      const originalName = replacement.flags?.ddbimporter?.originalItemName;
      const parsed = candidates().find((item) =>
        (item.name === replacement.name || (originalName && originalName === item.name))
        && item.type === replacement.type,
      );
      if (!parsed?._id) continue;
      claimed.add(parsed._id);
      pairs.push([parsed, replacement]);
    }

    for (const [parsed, replacement] of pairs) {
      const state = states.get(parsed._id!)!;
      if (state.useSpent && "uses" in parsed.system && "uses" in replacement.system
        && parsed.system.uses && replacement.system.uses) {
        const spent = parsed.system.uses.spent;
        const max = `${replacement.system.uses.max ?? ""}`.trim();
        replacement.system.uses.spent = typeof spent === "number" && (/^\d+$/).test(max)
          ? Math.min(Math.max(spent, 0), Number.parseInt(max))
          : spent;
      }
      if (state.activityUseSpent) {
        DDBItemImporter.restoreActivityUseSpent(
          parsed as TAll5eItemDocuments, replacement as TAll5eItemDocuments, state.activityUseSpent,
        );
      }
    }
  }

  static async removeItems(itemList: TAll5eItemDocuments[], itemsToRemove: TAll5eItemDocuments[]): Promise<TAll5eItemDocuments[]> {
    return new Promise((resolve) => {
      resolve(
        itemList.filter(
          (item) =>
            !itemsToRemove.some((newItem) => {
              const originalNameMatch = newItem.flags?.ddbimporter?.originalItemName
                ? newItem.flags.ddbimporter.originalItemName === item.name
                : false;
              const nameMatch = item.name === newItem.name || originalNameMatch;
              const linkMatch = newItem.flags?.ddbimporter?.replacedId === item._id
                && item.flags?.ddbimporter?.overrideId === newItem.flags?.ddbimporter?.overrideId;
              return linkMatch || (nameMatch && item.type === newItem.type);
            }),
        ),
      );
    });
  }


  /**
   * Deletes items from the inventory bases on which sections a user wants to update
   * Possible sections:
   * - class
   * - feat
   * - weapon
   * - equipment
   * - inventory: consumable, loot, tool and container
   * - spell
   * @param {Array} excludedList list of items to not remove
   * @returns {Promise<Array<string>>} list of item ids removed
   */
  async clearItemsByUserSelection(excludedList: Item.Implementation[] = []): Promise<string[]> {
    const includedItems = DDBCharacterImporter.getCharacterUpdatePolicyTypes();
    // collect all items belonging to one of those inventory item categories
    const ownedItems = this.actor.getEmbeddedCollection("Item");
    const toRemove = ownedItems
      .filter(
        (item) =>
          includedItems.includes(item.type)
          && !excludedList.some((excluded) => excluded._id === item.id)
          && !this.nonMatchedItemIds.includes(item.id),
      )
      .filter((item) => !foundry.utils.getProperty(item, "flags.ddbimporter.ignoreItemImport"))
      .map((item) => item.id);

    logger.debug("Removing the following character items", toRemove);
    if (toRemove.length > 0) {
      await this.actor.deleteEmbeddedDocuments("Item", toRemove);
    }
    return toRemove;
  }

  async updateImage() {
    const source = this.ddbCharacter.source;
    if (!source) throw new Error("DDBCharacterImporter: no DDB character source data available for image update");
    const data = source.ddb;
    logger.debug("Checking if image needs updating");
    // updating the image?
    let imagePath = this.actor.img;
    const decorations = data.character.decorations;
    const userHasPermission = !(utils.getSetting<boolean>("restrict-to-trusted") && !game.user.isTrusted);
    if (
      userHasPermission
      && decorations?.avatarUrl
      && decorations.avatarUrl !== ""
      && (!imagePath
        || this.settings.updatePolicyImage
        || utils.isDefaultOrPlaceholderImage(imagePath))
    ) {
      this.notifier("Uploading avatar image");
      const filename = utils.referenceNameString(`${data.character.id}-${data.character.name}`);

      const uploadDirectory = utils.getSetting<string>("image-upload-directory").replace(/^\/|\/$/g, "");
      imagePath = await FileHelper.uploadRemoteImage(decorations.avatarUrl, uploadDirectory, filename);
      this.result.character.img = imagePath ?? undefined;
      if (decorations?.frameAvatarUrl && decorations.frameAvatarUrl !== "") {
        const extras = decorations.avatarFrameExtras;
        let framePath: string | null = null;
        let blob: Blob | null = null;
        if (FrameAnimator.isSpriteExtras(extras)) {
          this.notifier("Building animated avatar frame");
          // DDB hides the base frame PNG via CSS display:none whenever sprite
          // extras are present; omit baseUrl to keep the portrait cut-out.
          blob = await FrameAnimator.buildWebM({
            baseUrl: null,
            spriteUrl: extras.animatedAvatarFrameUrl,
            reflectionUrl: extras.reflectionAvatarFrameUrl,
            frameWidth: extras.frameWidth,
            frameHeight: extras.frameHeight,
            frameCount: extras.frameCount,
            gridCols: extras.gridCols,
            gridRows: extras.gridRows,
            durationMs: extras.animationDurationMs,
            cssAnimationName: extras.cssAnimationName,
          });
        } else if (FrameKeyframeRenderer.isKeyframeExtras(extras)) {
          this.notifier("Building keyframe-animated avatar frame");
          // Keyframe extras DO draw the base frame; the overlays animate on top.
          blob = await FrameKeyframeRenderer.buildWebM({
            baseFrameUrl: decorations.frameAvatarUrl,
            extras,
          });
        }
        if (blob) {
          framePath = await FileHelper.uploadBlob(blob, uploadDirectory, `frame-${filename}`, "webm");
        } else if (extras) {
          logger.warn("Animated frame build failed, falling back to static frame PNG");
        }
        if (!framePath) {
          framePath = await FileHelper.uploadRemoteImage(decorations.frameAvatarUrl, uploadDirectory, `frame-${filename}`);
        }
        foundry.utils.setProperty(this.result.character, "flags.ddbimporter.framePath", framePath);
        if (framePath) {
          // Tokenizer-2 caches its frame loaders; bust the cache so the new
          // file shows up on the next Frame Browser open.
          const { clearDDBFrameCache } = await import(/* webpackMode: "eager" */ "../hooks/init/tokenizer2Frames");
          clearDDBFrameCache();
        }
      }
    } else {
      this.result.character.img = this.actor.img ?? undefined;
    }

    const originalToken = this.actorOriginal.prototypeToken;
    if (utils.isDefaultOrPlaceholderImage(originalToken?.texture?.src)) {
      foundry.utils.setProperty(this.result.character, "prototypeToken.texture.src", this.result.character.img);
    } else if (originalToken && foundry.utils.hasProperty(this.actorOriginal, "prototypeToken.texture.src")) {
      // we only adjust the prototype token if we have an original
      foundry.utils.setProperty(this.result.character, "prototypeToken.texture.src", originalToken.texture?.src);
      foundry.utils.setProperty(this.result.character, "prototypeToken.texture.scaleX", originalToken.texture?.scaleX);
      foundry.utils.setProperty(this.result.character, "prototypeToken.texture.scaleY", originalToken.texture?.scaleY);
      foundry.utils.setProperty(this.result.character, "prototypeToken.width", originalToken.width);
      foundry.utils.setProperty(this.result.character, "prototypeToken.height", originalToken.height);
      foundry.utils.setProperty(this.result.character, "prototypeToken.ring", originalToken.ring);
    }
  }


  async enrichCharacterItems(items: TAll5eItemDocuments[]): Promise<TAll5eItemDocuments[]> {

    await Iconizer.preFetchDDBIconImages();

    // if we still have items to add, add them
    if (items.length > 0) {
      this.notifier("Copying existing data flags");
      await this.copySupportedCharacterItemFlags(items);

      if (this.settings.activeEffectCopy) {
        this.notifier("Copying Item Active Effects");
        items = await this.copyCharacterItemEffects(items);
      }

      const iconizerSettings = {
        ddbItem: utils.getSetting<boolean>("character-update-policy-use-ddb-item-icons"),
        inBuilt: utils.getSetting<boolean>("character-update-policy-use-inbuilt-icons"),
        srdIcons: utils.getSetting<boolean>("character-update-policy-use-srd-icons"),
        ddbSpell: utils.getSetting<boolean>("character-update-policy-use-ddb-spell-icons"),
        ddbGenericItem: utils.getSetting<boolean>("character-update-policy-use-ddb-generic-item-icons"),
        excludeCheck: true,
      };

      items = await Iconizer.updateIcons({
        settings: iconizerSettings,
        documents: items,
        srdIconUpdate: utils.getSetting<boolean>("character-update-policy-use-srd-icons"),
      }) as TAll5eItemDocuments[]; // we know these are right, as we pass in the same docs
    }

    items = items.map((item) => {
      if (!item.effects) item.effects = [];
      const itemDescription = item.system.description;
      const description = foundry.utils.getProperty(item, "system.description.value");
      if (itemDescription && description) {
        itemDescription.value = `<div class="ddb">
${description}
</div>`;
        itemDescription.chat = (itemDescription.chat ?? "").trim() !== ""
          ? `<div class="ddb">
${itemDescription.chat}
</div>`
          : "";
      }
      return item;
    });

    return items;
  }

  async createCharacterItems(items: TAll5eItemDocuments[], keepIds = false) {
    const options: {
      keepId?: boolean;
      applyFeatures?: boolean;
      addFeatures?: boolean;
      promptAddFeatures?: boolean;
    } = foundry.utils.duplicate(SETTINGS.DISABLE_FOUNDRY_UPGRADE);
    if (keepIds) options["keepId"] = true;

    await DDBEffectImporter.importStandaloneEffects(items);
    // we have to break these out into class and non-class because of
    // https://gitlab.com/foundrynet/foundryvtt/-/issues/5312
    const klassItems = items.filter((item) => ["class", "subclass"].includes(item.type));
    const nonKlassItems = items.filter((item) => !["class", "subclass"].includes(item.type));

    if (klassItems.length > 0) {
      logger.debug(`Adding the following class items, keep Ids? ${keepIds}`, { options, items: foundry.utils.duplicate(klassItems) });
      for (const klassItem of klassItems) {
        // console.warn(`Importing ${klassItem.name}`, klassItem);
        await this.actor.createEmbeddedDocuments("Item", [klassItem as any], options);
      }
    }
    if (nonKlassItems.length > 0) {
      logger.debug(`Adding the following non-class items, keep Ids? ${keepIds}`, { options, items: foundry.utils.duplicate(nonKlassItems) });
      if (CONFIG.DDBI.DEV.enabled && CONFIG.DDBI.DEV.itemImportSingle) {
        for (const nonKlassItem of nonKlassItems) {
          logger.info(`Importing ${nonKlassItem.name}`, nonKlassItem);
          await this.actor.createEmbeddedDocuments("Item", [nonKlassItem as any], options);
        }
      } else {
        await this.actor.createEmbeddedDocuments("Item", nonKlassItems as any, options);
      }

    }
  }

  /**
   * Give every item after the first that shares an `_id` a new one, in place. Generated ids are
   * truncated name stubs (`utils.namedIDStub`), so two different names can meet ("Bloodcurse (H)"
   * and "Bloodseal (H)" both give `ddbBloodH124IIII`), and Foundry rejects the whole keepId create
   * batch over one duplicate. The new id keeps the stub and swaps its last two characters for a
   * counter, so it stays stable across re-imports; it also avoids every id in `reservedIds`.
   */
  static dedupeItemIds(items: { _id?: string | null; name?: string }[], reservedIds: Iterable<string> = []): void {
    const seen = new Set<string>();
    const taken = new Set<string>([...reservedIds, ...items.map((i) => i._id).filter((id): id is string => !!id)]);
    for (const item of items) {
      if (!item._id) continue;
      if (!seen.has(item._id)) {
        seen.add(item._id);
        continue;
      }
      const stem = item._id.slice(0, 14);
      let n = 2;
      let candidate = `${stem}${String(n).padStart(2, "0")}`;
      while (taken.has(candidate) && n < 99) {
        n++;
        candidate = `${stem}${String(n).padStart(2, "0")}`;
      }
      if (taken.has(candidate)) candidate = foundry.utils.randomID();
      logger.warn(`Item "${item.name}" shares the id ${item._id} with another item, using ${candidate}`);
      item._id = candidate;
      seen.add(candidate);
      taken.add(candidate);
    }
  }

  async importCharacterItems(items: TAll5eItemDocuments[], keepIds = false) {
    if (items.length > 0) {
      this.notifier("Adding items to character");
      if (keepIds) DDBCharacterImporter.dedupeItemIds(items, this.actor.items.map((i) => i.id).filter((id): id is string => !!id));

      const newItems = items.filter((i) => !i._id || i._id === null || i._id === undefined);
      const updateItems = items.filter((i) => i._id && i._id !== null && i._id !== undefined);

      await this.createCharacterItems(newItems, false);
      await this.createCharacterItems(updateItems, keepIds);
    }
  }

  async keepNonDDBItems(ddbItems: TAll5eItemDocuments[]) {
    const lastImportId = foundry.utils.getProperty(this.actorOriginal, "flags.ddbimporter.importId");
    if (this.settings.ignoreNonDDBItems) {
      const items = this.actor.getEmbeddedCollection("Item");
      await items.forEach((item) => {
        const ddbMatchedItem = ddbItems.some((ddbItem) =>
          item.name === ddbItem.name
          && item.type === ddbItem.type
          && foundry.utils.getProperty(item, "flags.ddbimporter.id") === foundry.utils.getProperty(ddbItem, "flags.ddbimporter.id"),
        );
        if (!ddbMatchedItem) {
          // if item not replaced by compendium swap or
          if (foundry.utils.getProperty(item, "flags.ddbimporter.importId") !== lastImportId) {
            this.nonMatchedItemIds.push(item.id);
          }
        }
      });
    }
  }

  static async getIndividualOverrideItems(overrideItems: TAll5eItemDocuments[]): Promise<TAll5eItemDocuments[]> {
    const label = CompendiumHelper.getCompendiumLabel("custom");
    const compendium = CompendiumHelper.getCompendium(label);
    if (!compendium) throw new Error(`DDBCharacterImporter: unable to find override compendium "${label}"`);

    const compendiumItems: TAll5eItemDocuments[] = await Promise.all(overrideItems
      .filter((item) => foundry.utils.hasProperty(item, "flags.ddbimporter.overrideId")
        && compendium.index.has(foundry.utils.getProperty(item, "flags.ddbimporter.overrideId") as string))
      .map(async (item) => {
        const doc = await compendium.getDocument(foundry.utils.getProperty(item, "flags.ddbimporter.overrideId") as string) as Item.Implementation;
        const compendiumItem: TAll5eItemDocuments = foundry.utils.duplicate(doc) as unknown as TAll5eItemDocuments;
        foundry.utils.setProperty(compendiumItem, "flags.ddbimporter.pack", `${compendium.metadata.id}`);
        if (foundry.utils.hasProperty(item, "flags.ddbimporter.overrideItem")) {
          foundry.utils.setProperty(compendiumItem, "flags.ddbimporter.overrideItem", foundry.utils.getProperty(item, "flags.ddbimporter.overrideItem"));
        } else {
          foundry.utils.setProperty(compendiumItem, "flags.ddbimporter.overrideItem", {
            name: item.name,
            type: item.type,
            ddbId: item.flags.ddbimporter?.id,
          });
        }

        return compendiumItem;
      }));

    const matchingOptions = {
      looseMatch: false,
      monster: false,
      keepId: true,
      keepDDBId: true,
      overrideId: true,
      linkItemFlags: true,
    };
    const remappedItems: TAll5eItemDocuments[] = await DDBItemImporter.updateMatchingItems(overrideItems, compendiumItems, matchingOptions) as TAll5eItemDocuments[];

    return remappedItems;
  }

  static restoreDDBMatchedFlags(
    existing: I5ePCItem,
    item: I5ePCItem,
    defaults: IPlayStateRetainDefaults = { useSpent: false, activityUseSpent: false, quantity: false },
    retainedSpentIds?: Set<string>,
    decisions?: Record<string, boolean> | null,
    retainedStates?: Map<string, IRetainedSpentState>,
  ) {
    // the match comes from the actor's embedded collection, so it is a live Item: its
    // system.activities is an ActivityCollection that neither keyed access nor
    // Object.values can read, and its system deep clones as data models
    const existingItem = DDBItemImporter.sourceData(existing);
    const ddbItemFlags = foundry.utils.getProperty(existingItem, "flags.ddbimporter") as IDDBImporterFlags;
    logger.debug(`Item flags for ${existingItem.name}`, ddbItemFlags);
    // we retain some flags that might change the nature of the import for this item
    // these flags are used elsewhere
    [
      "ignoreItemImport",
      "ignoreItemUpdate",
      "overrideId",
      "overrideItem",
      "ddbCustomAdded",
    ].forEach((flag) => {
      if (foundry.utils.hasProperty(ddbItemFlags, flag)) {
        logger.debug(`Overriding ${flag} for ${item.name} to ${ddbItemFlags[flag]}`);
        foundry.utils.setProperty(item, `flags.ddbimporter.${flag}`, ddbItemFlags[flag]);
      }
    });
    // some items get ignored completly, if so we don't match these
    if (!(foundry.utils.getProperty(ddbItemFlags, "ignoreItemImport") ?? false)) {
      logger.debug(`Updating ${item.name} with id`);
      item["_id"] = foundry.utils.getProperty(existing, "id") as string
        ?? foundry.utils.getProperty(existingItem, "_id") as string;
      if (foundry.utils.getProperty(ddbItemFlags, "ignoreIcon") ?? false) {
        logger.debug(`Retaining icons for ${item.name}`);
        foundry.utils.setProperty(item, "flags.ddbimporter.matchedImg", existingItem.img);
        foundry.utils.setProperty(item, "flags.ddbimporter.ignoreIcon", true);
      }
      if (DDBItemImporter.retainFlagValue<boolean>(ddbItemFlags, item, "retainResourceConsumption") ?? false) {
        logger.debug(`Retaining resources for ${item.name}`);
        if ("activities" in item.system && "activities" in existingItem.system) {
          for (const [key, activity] of Object.entries(item.system.activities)) {
            const original = existingItem.system.activities[key];
            if (original) {
              activity.consumption = original.consumption;
              item.system.activities[key] = activity;
            }
          }
        }
        if (foundry.utils.hasProperty(existingItem.system, "uses") && foundry.utils.hasProperty(item.system, "uses")) {
          item.system.uses.recovery = foundry.utils.deepClone(existingItem.system.uses.recovery);
        }
        foundry.utils.setProperty(item, "flags.ddbimporter.retainResourceConsumption", true);
        if (foundry.utils.hasProperty(existingItem, "flags.link-item-resource-5e") ?? false) {
          foundry.utils.setProperty(item, "flags.link-item-resource-5e", foundry.utils.getProperty(existingItem, "flags.link-item-resource-5e"));
        }
      }
      // a play-state review choice for this item overrides the flags and defaults
      const decided = (field: string): boolean | undefined => decisions?.[`item:${item._id}:${field}`];
      let keptUseSpent = false;
      if (foundry.utils.hasProperty(existingItem.system, "uses") && foundry.utils.hasProperty(item.system, "uses")) {
        const keepSpent = decided("uses")
          ?? ((DDBItemImporter.retainFlagValue<boolean>(ddbItemFlags, item, "retainUseSpent") ?? false) || defaults.useSpent);
        // an earlier copy with no uses pool has no count to carry: an item that gains its uses from an
        // update keeps the new parse's (a shield that starts with no charges would otherwise start full).
        // The live prepared maximum counts too: an enchantment can give a pool its source lacks, and
        // the play-state review offers that item's count on the same evidence
        const existingMax = foundry.utils.getProperty(existingItem.system, "uses.max");
        const liveMax = foundry.utils.getProperty(existing, "system.uses.max");
        const existingHasPool = (existingMax !== null && existingMax !== undefined && existingMax !== "")
          || (typeof liveMax === "number" && liveMax > 0);
        // and a parse that dropped its pool (uses moved onto an activity) has nowhere to put it
        const parsedMax = item.system.uses.max;
        const parsedHasPool = parsedMax !== null && parsedMax !== undefined && parsedMax !== "";
        if (keepSpent && existingHasPool && parsedHasPool) {
          item.system.uses.spent = foundry.utils.deepClone(existingItem.system.uses.spent);
          keptUseSpent = true;
          if (item._id) retainedSpentIds?.add(item._id);
        }
      }
      // the default keeps every activity, widening an enricher's named list
      let retainActivitySpent: TActivityUseSpentSelection = defaults.activityUseSpent
        ? true
        : forwardedActivitySelection(ddbItemFlags, item, existingItem) ?? false;
      if (decisions && "activities" in item.system) {
        // per-activity review choices turn the selection into an explicit list of activity ids:
        // names can repeat on one item (or be blank), so a choice for one must not reach the others
        let anyDecided = false;
        const activityIds: string[] = [];
        for (const activity of Object.values(item.system.activities)) {
          const choice = decided(`activity:${activity._id}`);
          if (choice !== undefined) anyDecided = true;
          const keep = choice ?? (retainActivitySpent === true
            || (Array.isArray(retainActivitySpent) && retainActivitySpent.includes(activity.name ?? "")));
          if (keep && activity._id) activityIds.push(activity._id);
        }
        if (anyDecided) retainActivitySpent = { activityIds };
      }
      const keptActivitySpent = Array.isArray(retainActivitySpent)
        ? retainActivitySpent.length > 0
        : typeof retainActivitySpent === "object" ? retainActivitySpent.activityIds.length > 0 : retainActivitySpent;
      if (keptActivitySpent) {
        DDBItemImporter.restoreActivityUseSpent(existingItem, item, retainActivitySpent);
        if (item._id) retainedSpentIds?.add(item._id);
      }
      if (item._id && (keptUseSpent || keptActivitySpent)) {
        retainedStates?.set(item._id, {
          useSpent: keptUseSpent,
          activityUseSpent: keptActivitySpent ? retainActivitySpent : false,
        });
      }
      const keepQuantity = decided("quantity")
        ?? ((DDBItemImporter.retainFlagValue<boolean>(ddbItemFlags, item, "retainQuantity") ?? false) || defaults.quantity);
      if (keepQuantity) {
        if ("quantity" in existingItem.system && "quantity" in item.system) {
          logger.debug(`Retaining quantity for ${item.name}`);
          item.system.quantity = existingItem.system.quantity;
        }
      }
      // the item config's retain choices live only on the item, so carry them to the new copy;
      // a value the parsed item sets itself (from an enricher) wins. The activity selection is the
      // exception: a user's "retain all" outranks an enricher's list of activity names, and
      // remembered names join that list
      for (const flag of ["retainUseSpent", "retainQuantity"] as const) {
        const parsedValue = foundry.utils.getProperty(item, `flags.ddbimporter.${flag}`);
        const existingValue = ddbItemFlags?.[flag];
        if ((parsedValue === undefined || parsedValue === null || parsedValue === false) && existingValue) {
          foundry.utils.setProperty(item, `flags.ddbimporter.${flag}`, existingValue);
        }
      }
      const activitySelection = forwardedActivitySelection(ddbItemFlags, item, existingItem);
      if (activitySelection) {
        foundry.utils.setProperty(item, "flags.ddbimporter.retainActivityUseSpent", activitySelection);
      }
    }
    if (foundry.utils.getProperty(ddbItemFlags, "ddbCustomAdded") ?? false) {
      item.system = foundry.utils.deepClone(existingItem.system) as any;
      item.type = foundry.utils.deepClone(existingItem.type) as any;
    }
    return item;
  }

  // checks for existing items, and depending on options will keep or replace with imported item
  async mergeExistingItems(items: I5ePCItem[]) {
    if (this.actorOriginal.flags?.ddbimporter) {
      const ownedItems = this.actor.getEmbeddedCollection("Item") as unknown as TImporterItem[];

      const nonMatchedItems = [];
      const matchedItems = [];

      for (let item of items) {
        const existingItem = DDBDataUtils.findMatchedDDBItem(item, ownedItems, matchedItems);
        logger.debug(`Checking ${item.name} for existing match`, existingItem);

        if (existingItem) {
          // we use flags on the item to determine if we keep various properties
          // NOW IS THE TIME!
          item = DDBCharacterImporter.restoreDDBMatchedFlags(
            existingItem as unknown as I5ePCItem, item, this.settings.retainDefaults, this.retainedSpentIds,
            this.playStateDecisions, this.retainedSpentStates,
          );
          // we can now determine if we are going to ignore this item or not,
          // this effectively filters out the items we don't want and they don't
          // get returned from this function
          const ignoreItemImport = foundry.utils.getProperty(item, "flags.ddbimporter.ignoreItemImport") ?? false;
          if (!ignoreItemImport) {
            logger.debug(`Importing matched item ${item.name}`);
            matchedItems.push(item);
          }
        } else {
          nonMatchedItems.push(item);
        }
      }

      logger.debug("Finished retaining items");
      return nonMatchedItems.concat(matchedItems);
    } else {
      return items;
    }
  }

  async fetchCharacterItems() {
    logger.debug("Calculating items to create and update...");
    this.notifier("Calculating items to create and update...");
    let items = this.filterItemsByUserSelection();

    logger.debug("Checking existing items for details...");
    this.notifier("Checking existing items for details...");

    items = await this.mergeExistingItems(items);
    await this.keepNonDDBItems(items);

    logger.debug("Removing found items...");
    this.notifier("Clearing items for recreation...");
    await this.clearItemsByUserSelection();

    // item spells are cast activities on their items (linked to the spells compendium during
    // the parse), never separate spell documents on the sheet
    logger.debug("Finished item fetch");
    return items;
  }

  async processCharacterItems(items: I5eItemData[]) {
    let compendiumItems: I5eItemData[] = [];
    let overrideCompendiumItems: I5eItemData[] = [];
    let individualCompendiumItems: I5eItemData[] = [];
    const parsedItems = items;

    // First we do items that are individually marked as override
    const individualOverrideItems = items.filter((item: any) => {
      const overrideId = foundry.utils.getProperty(item, "flags.ddbimporter.overrideId");
      return overrideId !== undefined && overrideId !== "NONE";
    });

    if (individualOverrideItems.length > 0) {
      const individualOverrideCompendiumItems = await DDBCharacterImporter.getIndividualOverrideItems(individualOverrideItems);
      individualCompendiumItems = individualOverrideCompendiumItems;
      // remove existing items from those to be imported
      logger.info("Removing matching Override compendium items");
      items = await DDBCharacterImporter.removeItems(items, individualCompendiumItems);
    }

    /**
     * First choice is override compendium
     */
    if (this.settings.useOverrideCompendiumItems) {
      logger.info("Removing matching Override compendium items");
      const compendiumOverrideItems = await DDBItemImporter.getCompendiumItems(items, "custom", { linkItemFlags: true });
      overrideCompendiumItems = compendiumOverrideItems;
      // remove existing items from those to be imported
      items = await DDBCharacterImporter.removeItems(items, overrideCompendiumItems);
    }

    if (this.settings.useExistingCompendiumItems) {
      logger.info("Removing compendium items");
      const compendiumFeatureItems = await DDBItemImporter.getCompendiumItems(items, "features");
      const compendiumInventoryItems = await DDBItemImporter.getCompendiumItems(items, "inventory");
      const compendiumSpellItems = await DDBItemImporter.getCompendiumItems(items, "spells");
      const compendiumClassItems = await DDBItemImporter.getCompendiumItems(items, "class");
      const compendiumSubClassItems = await DDBItemImporter.getCompendiumItems(items, "subclass");
      const compendiumRaceItems = await DDBItemImporter.getCompendiumItems(items, "race");
      const compendiumTraitsItems = await DDBItemImporter.getCompendiumItems(items, "trait");
      const compendiumBackgroundsItems = await DDBItemImporter.getCompendiumItems(items, "background");

      compendiumItems = compendiumItems.concat(
        compendiumInventoryItems,
        compendiumSpellItems,
        compendiumFeatureItems,
        compendiumClassItems,
        compendiumSubClassItems,
        compendiumRaceItems,
        compendiumTraitsItems,
        compendiumBackgroundsItems,
      );
      // remove existing items from those to be imported
      items = await DDBCharacterImporter.removeItems(items, compendiumItems);
    }

    // import remaining items to character
    if (items.length > 0) {
      this.notifier("Adding DDB generated items");
      logger.debug(`Adding DDB generated items...`, items);
      items = await this.enrichCharacterItems(items);
      await this.importCharacterItems(items, true);
    }

    for (const replacements of [compendiumItems, overrideCompendiumItems, individualCompendiumItems]) {
      DDBCharacterImporter.carryRetainedSpent(parsedItems, replacements, this.retainedSpentStates);
    }

    // now import any compendium items that we matched
    if (this.settings.useExistingCompendiumItems) {
      this.notifier("Adding DDB compendium items");
      logger.info("Adding DDB compendium items:", compendiumItems);
      await this.createCharacterItems(compendiumItems, false);
    }

    if (this.settings.useOverrideCompendiumItems) {
      this.notifier("Adding Override compendium items");
      logger.info("Adding Override compendium items:", overrideCompendiumItems);
      await this.createCharacterItems(overrideCompendiumItems, false);
    }

    if (individualCompendiumItems.length > 0) {
      this.notifier("Adding Individual Override compendium items");
      logger.info("Adding Individual Override compendium items:", individualCompendiumItems);
      await this.createCharacterItems(individualCompendiumItems, false);
    }

    logger.debug("Finished importing items");
  }

  async preActiveEffects() {
    this.effectBackup = foundry.utils.duplicate(this.actor.effects) as unknown as I5eEffectData[];
    for (const e of this.effectBackup) {
      if (e.origin?.includes(".Item.")) {
        const parent: I5ePCItem | undefined = await fromUuid(e.origin) as unknown as I5ePCItem;
        logger.debug("Effect Backup flags", { e, parent });
        if (parent) foundry.utils.setProperty(e, "flags.ddbimporter.type", parent.type);
      }
    }
    await this.deleteAllEmbedded("ActiveEffect");
  }

  /**
   * Deletes every embedded document of a type. The client turns deleteAll into a list of ids,
   * and another client (Midi-QOL on the active GM toggling Unconscious, say) can delete one of
   * them before the server does, which fails the whole batch, so retry against the current list.
   */
  async deleteAllEmbedded(type: "Item" | "ActiveEffect", attempts = 3) {
    for (let attempt = 1; ; attempt++) {
      try {
        await this.actor.deleteEmbeddedDocuments(type, [], { deleteAll: true });
        return;
      } catch (error) {
        if (attempt >= attempts || !utils.errorMessage(error).includes("does not exist")) throw error;
        logger.warn(`${type} removed by another client while clearing ${this.actor.name}, retrying`, { error });
      }
    }
  }

  async processActiveEffects() {
    logger.debug("Removing active effects");

    // remove current active effects
    const excludedItems = this.filterActorItemsByUserSelection(true);
    const ignoredItemIds = (this.actorOriginal.items ?? [])
      .filter((item) =>
        item.effects
        && item.effects.length > 0
        && (item.flags.ddbimporter?.ignoreItemImport
          || excludedItems.some((ei) => ei._id === item._id)
          || (item._id !== undefined && this.nonMatchedItemIds.includes(item._id))
        ),
      )
      .map((item) => item._id);

    const itemEffects = this.effectBackup.filter((ae) =>
      ae.origin?.includes(".Item."),
    );
    const ignoredEffects = this.effectBackup.filter((ae) =>
      ignoredItemIds.includes(ae.origin?.split(".").slice(-1)[0]),
    );
    const coreStatusEffects = this.effectBackup.filter((ae) => {
      const isStatus = (ae.statuses?.length ?? 0) > 0;
      const itemEffect = ae.origin?.includes(".Item.");
      return isStatus && !itemEffect;
    });
    // effects on the character that are not from items, or corestatuses
    // nor added by ddb importer
    const charEffects = this.effectBackup.filter((ae) =>
      !ignoredItemIds.some((id) => ae._id === id)
      && !ae.flags?.ddbimporter?.characterEffect
      && !((ae.statuses?.length ?? 0) > 0)
      && !ae.origin?.includes(".Item."),
    );
    // effects that are added by the ddb importer that are not item effects
    const ddbGeneratedCharEffects = this.effectBackup.filter((ae) =>
      !ae.origin?.includes(".Item.") && ae.flags?.ddbimporter?.characterEffect,
    );

    const spellEffects: I5eEffectData[] = [];
    for (const e of itemEffects) {
      const isOther = coreStatusEffects.some((ae) => ae._id === e._id)
        || charEffects.some((ae) => ae._id === e._id)
        || ddbGeneratedCharEffects.some((ae) => ae._id === e._id);
      if (!isOther && foundry.utils.getProperty(e, "flags.ddbimporter.type") === "spell") {
        spellEffects.push(e);
      }
    }

    const remainingEffects = this.effectBackup
      .filter((e) =>
        // remove existing active item effects
        !itemEffects.map((ae) => ae._id).includes(e._id)
        // clear down ddb generated character effects such as skill bonuses
        && !ddbGeneratedCharEffects.map((ae) => ae._id).includes(e._id)
        // ignored effects always remain
        && !ignoredEffects.map((ae) => ae._id).includes(e._id)
        // clear down char effects
        && !charEffects.map((ae) => ae._id).includes(e._id)
        // clear down status effects
        && !coreStatusEffects.map((ae) => ae._id).includes(e._id)
        // ignore spell effects
        && !spellEffects.map((ae) => ae._id).includes(e._id),
      );

    logger.debug("Effect Removal Results", {
      ignoredItemIds, itemEffects, ignoredEffects, charEffects, coreStatusEffects, spellEffects,
      ddbGeneratedCharEffects, remainingEffects, backupEffects: this.effectBackup,
    });

    // are we trying to retain existing effects?
    if (this.settings.activeEffectCopy) {
      // add retained character effects to result
      const effects = ignoredEffects.concat(charEffects, coreStatusEffects, spellEffects, remainingEffects);
      this.result.character.effects = (this.result.character.effects ?? []).concat(effects);
    } else {
      this.result.character.effects = (this.result.character.effects ?? []).concat(ignoredEffects);
    }
  }

  fixUpCharacterEffects() {
    // if (!CONFIG.ActiveEffect.legacyTransferral) return;
    const abilityOverrideData = this.result.character.flags?.ddbimporter?.dndbeyond?.abilityOverrides;
    const abilityOverrides = abilityOverrideData ? abilityOverrideEffect(abilityOverrideData) : null;
    if (abilityOverrides && (abilityOverrides.system?.changes?.length ?? 0) > 0) {
      this.result.character.effects = (this.result.character.effects ?? []).concat(abilityOverrides);
    }
    this.result.character.effects = (this.result.character.effects ?? []).filter((e) => e !== undefined);
    this.result.character.effects.forEach((effect) => {
      const origins = ["Ability.Override", "AC", `Actor.${this.actor.flags.ddbimporter?.dndbeyond?.characterId}`];
      if (effect.origin && origins.includes(effect.origin)) {
        effect.origin = `Actor.${this.actor.id}`;
      }
    });
  }

  async addImportIdToItems() {
    const importId = this.importId;
    function addImportId<T extends I5eItemData>(items: T[]): T[] {
      return items.map((item) => {
        foundry.utils.setProperty(item, "flags.ddbimporter.importId", importId);
        return item;
      });
    }
    this.result.actions = addImportId(this.result.actions);
    this.result.classes = addImportId(this.result.classes);
    this.result.features = addImportId(this.result.features);
    this.result.inventory = addImportId(this.result.inventory);
    this.result.itemSpells = addImportId(this.result.itemSpells);
    this.result.spells = addImportId(this.result.spells);
  }

  /**
   * Rolls the actor back to its state before the import. Each step runs even when an earlier one
   * fails, so the actor data (including the temporary hit point bonus) is always restored.
   */
  async resetActor() {
    const steps: [string, () => Promise<unknown>][] = [
      ["items", () => this.deleteAllEmbedded("Item")],
      ["effects", () => this.deleteAllEmbedded("ActiveEffect")],
      ["actor data", () => this.actor.update(this.actorOriginal as unknown as Actor.UpdateInput, { recursive: true, keepId: true } as unknown as Parameters<typeof this.actor.update>[1])],
    ];
    for (const [name, step] of steps) {
      try {
        await step();
      } catch (error) {
        logger.error(`Unable to roll back ${name} for ${this.actor.name}`, { error });
      }
    }
  }

  getSettings() {
    this.settings = {
      updatePolicyName: utils.getSetting<boolean>("character-update-policy-name"),
      updatePolicyHP: utils.getSetting<boolean>("character-update-policy-hp"),
      updatePolicyHitDie: utils.getSetting<boolean>("character-update-policy-hit-die"),
      updatePolicyCurrency: utils.getSetting<boolean>("character-update-policy-currency"),
      updatePolicyBio: utils.getSetting<boolean>("character-update-policy-bio"),
      updatePolicyXP: utils.getSetting<boolean>("character-update-policy-xp"),
      updatePolicySpellUse: utils.getSetting<boolean>("character-update-policy-spell-use"),
      updatePolicyInspiration: utils.getSetting<boolean>("character-update-policy-inspiration"),
      updatePolicyLanguages: utils.getSetting<boolean>("character-update-policy-languages"),
      updatePolicyImage: utils.getSetting<boolean>("character-update-policy-image"),
      activeEffectCopy: utils.getSetting<boolean>("character-update-policy-active-effect-copy"),
      addCharacterEffects: utils.getSetting<boolean>("character-update-policy-add-midi-effects"),
      ignoreNonDDBItems: utils.getSetting<boolean>("character-update-policy-ignore-non-ddb-items"),
      useExistingCompendiumItems: false, // utils.getSetting<boolean>("character-update-policy-use-existing"),
      useOverrideCompendiumItems: utils.getSetting<boolean>("character-update-policy-use-override"),
      keepHPDamage: utils.getSetting<boolean>("character-update-policy-hp-keep-damage"),
      keepHPTemp: utils.getSetting<boolean>("character-update-policy-hp-keep-temp"),
      retainDefaults: {
        useSpent: utils.getSetting<boolean>("character-update-policy-retain-uses"),
        activityUseSpent: utils.getSetting<boolean>("character-update-policy-retain-activity-uses"),
        quantity: utils.getSetting<boolean>("character-update-policy-retain-quantity"),
      },
      reviewPlayState: utils.getSetting<boolean>("character-update-policy-review-play-state"),
      midiConfig: game.modules.get("midi-qol")?.active
        ? foundry.utils.deepClone(utils.getSetting<Record<string, any>>("ConfigSettings", "midi-qol"))
        : null,
    };
  }

  async resetHitPoints() {
    const hp = this.settings.updatePolicyHP
      ? this.result.character.system.attributes?.hp
      : this.actorOriginal.system.attributes?.hp;

    if (!hp) {
      logger.warn("DDBCharacterImporter: no hit point data found, skipping hit point reset");
      return;
    }

    if (this.settings.updatePolicyHP) {
      const removedHitPoints = this.result.character.flags?.ddbimporter?.removedHitPoints ?? 0;
      const totalHP = this.result.character.flags?.ddbimporter?.totalHP ?? 0;
      hp.value = totalHP - removedHitPoints;
    }

    await this.actor.update({
      "system.attributes.hp": hp,
    } as unknown as Actor.UpdateInput);

    if (!this.settings.updatePolicyHP || !this.originalHP) return;
    const keepHPDamage = this.playStateDecisions?.["actor:hp"] ?? this.settings.keepHPDamage;
    const keepHPTemp = this.playStateDecisions?.["actor:hp-temp"] ?? this.settings.keepHPTemp;
    const update: Record<string, number> = {};
    if (keepHPDamage) {
      // the new maximum is only known once the bonuses above and the items are prepared
      const newMax = DDBCharacterImporter.effectiveMaxHP(
        foundry.utils.getProperty(this.actor, "system.attributes.hp") as I5ePCHitPoints | undefined,
      ) ?? 0;
      update["system.attributes.hp.value"] = DDBCharacterImporter.hpKeepingDamage(this.originalHP, newMax);
    }
    if (keepHPTemp) {
      update["system.attributes.hp.temp"] = Math.max(0, this.originalHP.temp);
    }
    if (Object.keys(update).length === 0) return;
    logger.debug(`Keeping Foundry hit points for ${this.actor.name}`, { original: this.originalHP, update });
    await this.actor.update(update as unknown as Actor.UpdateInput);
  }

  /**
   * Records the live actor's prepared hit points, before setAtLeastOneHP and the character
   * update change them; the source data in actorOriginal has no prepared maximum.
   */
  captureOriginalHP() {
    const hp = foundry.utils.getProperty(this.actor, "system.attributes.hp") as I5ePCHitPoints | undefined;
    const max = DDBCharacterImporter.effectiveMaxHP(hp);
    this.originalHP = hp && max !== null && Number.isFinite(hp.value)
      ? { value: hp.value as number, max, temp: Number.isFinite(hp.temp) ? hp.temp as number : 0 }
      : null;
  }

  /**
   * The maximum current hit points can reach, including a temporary maximum bonus or penalty
   * (40 with +10 is 50). Damage taken is measured against this, or a 45/50 character would read as
   * undamaged and come back at 40/50.
   */
  static effectiveMaxHP(hp: I5ePCHitPoints | undefined): number | null {
    if (!hp) return null;
    if (Number.isFinite(hp.effectiveMax)) return hp.effectiveMax as number;
    if (!Number.isFinite(hp.max)) return null;
    return Math.max((hp.max as number) + (Number.isFinite(hp.tempmax) ? hp.tempmax as number : 0), 0);
  }

  /**
   * Current hit points that carry the damage taken in Foundry over to a new maximum: 12/31
   * re-imported at a maximum of 38 becomes 19/38.
   */
  static hpKeepingDamage(original: { value: number; max: number }, newMax: number): number {
    const damage = Math.max(0, original.max - original.value);
    return Math.max(0, newMax - damage);
  }

  /**
   * Item level spent uses kept from Foundry can exceed a maximum that went down (a feature
   * swapped out or a formula that shrank); activity spent is only clamped for literal maximums
   * when it is copied. Formula maximums are only resolved on the created documents.
   */
  async clampRetainedSpent() {
    if (this.retainedSpentIds.size === 0) return;
    const updates: Record<string, unknown>[] = [];
    const retainedItems = this.actor.getEmbeddedCollection("Item")
      .filter((item) => this.retainedSpentIds.has(item.id));
    for (const item of retainedItems) {
      const update = DDBCharacterImporter.overMaxSpentUpdate(item.system as unknown as IPreparedUsesHolder);
      if (update) updates.push({ _id: item.id, ...update });
    }
    this.retainedSpentIds.clear();
    if (updates.length === 0) return;
    logger.debug("Clamping kept spent uses to their new maximums", updates);
    await this.actor.updateEmbeddedDocuments("Item", updates as any);
  }

  /**
   * The update that brings prepared item and activity spent uses back within their maximum,
   * or null when none are over. A maximum of 0 means no uses, so it is never clamped to.
   */
  static overMaxSpentUpdate(system: IPreparedUsesHolder): Record<string, number> | null {
    const update: Record<string, number> = {};
    const over = (uses?: { spent?: number | null; max?: number | null }) =>
      uses && typeof uses.max === "number" && uses.max > 0 && typeof uses.spent === "number" && uses.spent > uses.max;

    if (over(system.uses)) update["system.uses.spent"] = system.uses!.max as number;
    const activities = system.activities ? Array.from(system.activities.values()) : [];
    for (const activity of activities) {
      if (activity.id && over(activity.uses)) {
        update[`system.activities.${activity.id}.uses.spent`] = activity.uses!.max as number;
      }
    }
    return Object.keys(update).length > 0 ? update : null;
  }

  async setAtLeastOneHP() {
    const hp = foundry.utils.getProperty(this.actor, "system.attributes.hp") as I5ePCHitPoints;

    if (!hp.bonuses) hp.bonuses = {};
    hp.bonuses.overall = `${hp.bonuses.overall ?? 0} + 1`;
    hp.value = (hp.value ?? 0) + 1;
    await this.actor.update({
      "system.attributes.hp": hp,
    } as unknown as Actor.UpdateInput);
  }

  async setSafeMidiQolConfig() {
    this.midiGuardHolder = await MidiImportGuard.begin(this.importId);
  }

  async restoreMidiQolConfig() {
    if (!this.midiGuardHolder) return;
    await MidiImportGuard.end(this.midiGuardHolder, this.importId);
    this.midiGuardHolder = null;
  }

  /**
   * Assembles the `debug-import-capture` document from a finished import.
   */
  static buildImportCapture({
    source, actor, settings, importError, versions, modules, derived = null, moduleSettings = null,
    sourceOrigin = null, sourceFile = null,
  }: {
    source: IDDBCharacterResponse | null;
    sourceOrigin?: "ddb" | "local" | null;
    sourceFile?: string | null;
    actor: TImporterActor;
    settings: DDBCharacterImporter["settings"];
    importError: string | null;
    versions: IDDBImportCapture["versions"];
    modules: string[];
    derived?: IDDBImportCaptureDerived | null;
    moduleSettings?: Record<string, unknown> | null;
  }): IDDBImportCapture {
    // midiConfig is the live midi-qol settings object: large, sometimes circular, and the
    // module list already records whether midi was present for the import
    const { midiConfig: _midiConfig, ...importSettings } = settings;
    return {
      // format 2: `source` is the pre-parse snapshot and `derived` carries the prepared totals
      format: 2,
      capturedAt: new Date().toISOString(),
      characterId: source?.ddb?.character?.id ?? null,
      versions,
      modules,
      importSettings,
      importError,
      source,
      actor: actor.toObject() as unknown as I5ePCData,
      ...(derived ? { derived } : {}),
      ...(moduleSettings ? { settings: moduleSettings } : {}),
      ...(sourceOrigin ? { sourceOrigin } : {}),
      ...(sourceOrigin === "local" ? { sourceFile } : {}),
    };
  }

  /**
   * Waits for dnd5e to create the cached spell copies of the actor's cast activities.
   * Item5e._onCreate starts those creates (onCreateActivities) without awaiting them, after a
   * compendium lookup per spell, so they land seconds after the import's own work. The import
   * capture, and anything that moves the actor into a compendium straight after the import, would
   * otherwise hold a random subset of them. Only casts whose spell resolves are waited for (dnd5e
   * skips the rest). The wait ends when every one has its copy, after timeoutMs, or once no item has
   * been created on the actor for quietMs, since an item updated in place never gets a copy.
   * Returns the names of the items whose casts are still without a copy.
   */
  static async settleCachedSpells(
    actor: TImporterActor, { timeoutMs = 60000, quietMs = 8000 }: { timeoutMs?: number; quietMs?: number } = {},
  ): Promise<string[]> {
    interface ICastActivity { id: string; cachedSpell?: unknown; spell?: { uuid?: string } }
    interface ISettleItem { id: string | null; name: string; system: unknown }
    const castsOf = (item: ISettleItem | undefined): ICastActivity[] =>
      (item?.system as { activities?: { getByType?: (type: string) => ICastActivity[] } } | undefined)
        ?.activities?.getByType?.("cast") ?? [];
    // the dnd5e item union is too wide to iterate typed; only these fields are read
    const items = actor.items as unknown as { get: (id: string) => ISettleItem | undefined } & Iterable<ISettleItem>;

    const pendingKeys: [string, string][] = [];
    for (const item of items) {
      for (const activity of castsOf(item)) {
        if (activity.cachedSpell || !activity.spell?.uuid) continue;
        if (await fromUuid(activity.spell.uuid)) pendingKeys.push([item.id ?? "", activity.id]);
      }
    }
    if (pendingKeys.length === 0) return [];

    // dnd5e creates the copies as new items, so a change in the item count marks a create
    const itemCount = () => (actor.items as unknown as { size: number }).size;
    let lastCount = itemCount();
    let lastCreate = Date.now();
    const started = Date.now();
    // activities are rebuilt whenever the item prepares, so look them up again on every pass
    const stillPending = () => pendingKeys.filter(([itemId, activityId]) => {
      const activity = castsOf(items.get(itemId)).find((cast) => cast.id === activityId);
      return activity && !activity.cachedSpell;
    });
    let pending = stillPending();
    while (pending.length > 0 && Date.now() - started < timeoutMs && Date.now() - lastCreate < quietMs) {
      await new Promise((resolve) => setTimeout(resolve, 250));
      const count = itemCount();
      if (count !== lastCount) {
        lastCount = count;
        lastCreate = Date.now();
      }
      pending = stillPending();
    }
    return [...new Set(pending.map(([itemId]) => items.get(itemId)?.name ?? itemId))];
  }

  /** Settings whose values are credentials and must never leave the world. */
  static SECRET_SETTING_PATTERN = /cookie|key|token|secret|patreon/i;

  /**
   * Every registered module setting as the import saw it. The parse branches on dozens of
   * them (spells on items as activities, container policies, effect toggles), so a replay
   * without them compares against a different import.
   */
  static collectModuleSettings(): Record<string, unknown> {
    const result: Record<string, unknown> = {};
    for (const key of Object.keys(SETTINGS.GET_ALL_SETTINGS())) {
      if (DDBCharacterImporter.SECRET_SETTING_PATTERN.test(key)) {
        result[key] = "REDACTED";
        continue;
      }
      try {
        result[key] = utils.getSetting<unknown>(key);
      } catch (_error) {
        // a setting registered late (or not at all in this world) is simply absent
      }
    }
    return result;
  }

  /**
   * The sheet totals dnd5e computes at prepareData and toObject() leaves out: what a user
   * reads on the sheet, and what the lifecycle audit needs to check the parsed numbers.
   */
  static deriveSheetValues(actor: TImporterActor): IDDBImportCaptureDerived {
    const system: any = actor.system ?? {};
    const num = (value: unknown): number | null => (typeof value === "number" && Number.isFinite(value) ? value : null);
    const record = (source: Record<string, any> | undefined, pick: (entry: any) => unknown): Record<string, number | null> =>
      Object.fromEntries(Object.entries(source ?? {}).map(([key, entry]) => [key, num(pick(entry))]));
    return {
      ac: num(system.attributes?.ac?.value),
      hpMax: num(system.attributes?.hp?.max),
      prof: num(system.attributes?.prof),
      abilities: Object.fromEntries(Object.entries(system.abilities ?? {}).map(([key, ability]: [string, any]) => [
        key, { value: num(ability?.value), mod: num(ability?.mod), save: num(ability?.save?.value ?? ability?.save) },
      ])),
      skills: record(system.skills, (skill) => skill?.total),
      spells: record(system.spells, (slot) => slot?.max),
      movement: record(system.attributes?.movement, (value) => value),
      senses: record(system.attributes?.senses, (value) => value),
      init: num(system.attributes?.init?.total),
    };
  }

  /**
   * Downloads the proxy response and the finished actor as one `<id>-<name>-import.json`,
   */
  downloadImportCapture(importError: string | null) {
    if (!utils.getSetting<boolean>("debug-import-capture")) return;
    try {
      const capture = DDBCharacterImporter.buildImportCapture({
        // process() mutates source in place; the audit replays the snapshot taken at fetch time
        source: this.ddbCharacter.sourceSnapshot ?? this.ddbCharacter.source,
        sourceOrigin: this.ddbCharacter.sourceOrigin,
        sourceFile: this.ddbCharacter.sourceFile,
        actor: this.actor,
        settings: this.settings,
        importError,
        derived: DDBCharacterImporter.deriveSheetValues(this.actor),
        moduleSettings: DDBCharacterImporter.collectModuleSettings(),
        versions: {
          game: game.version,
          system: game.system.version,
          ddbimporter: game.modules.get("ddb-importer")?.version ?? "unknown",
        },
        modules: game.modules.filter((m) => m.active).map((m) => m.id),
      });
      const characterId = capture.characterId ?? this.ddbCharacter.characterId ?? "unknown";
      const name = this.ddbCharacter.source?.ddb?.character?.name ?? this.actor.name;
      FileHelper.download(JSON.stringify(capture), `${characterId}-${name}-import.json`, "application/json");
    } catch (error) {
      logger.warn("Unable to build the import capture", { error });
    }
  }

  /**
   * Pairs the parsed items with the live owned items they will replace, the same way
   * mergeExistingItems does, without changing either.
   */
  pairExistingItems(items: I5ePCItem[]): IPlayStatePair[] {
    if (!this.actorOriginal.flags?.ddbimporter) return [];
    const ownedItems = this.actor.getEmbeddedCollection("Item") as unknown as TImporterItem[];
    const matchedItems: I5ePCItem[] = [];
    const pairs: IPlayStatePair[] = [];
    for (const item of items) {
      const existing = DDBDataUtils.findMatchedDDBItem(item, ownedItems, matchedItems);
      if (!existing) continue;
      pairs.push({ item, existing });
      // mergeExistingItems only counts imported matches against later double matching
      const ignored = foundry.utils.getProperty(existing, "flags.ddbimporter.ignoreItemImport")
        || foundry.utils.getProperty(item, "flags.ddbimporter.ignoreItemImport");
      if (!ignored) matchedItems.push(item);
    }
    return pairs;
  }

  /**
   * Shows the play-state review when there are differences. Resolves false when the user
   * cancels the import. Runs before anything is written to the actor.
   */
  async reviewPlayState(): Promise<boolean> {
    const rows = [
      ...PlayStateReview.actorRows({
        parsed: this.result.character,
        classes: this.result.classes,
        original: this.actorOriginal,
        liveHP: this.originalHP,
        liveSpellSlots: this.originalSpellSlots,
        policies: {
          hp: this.settings.updatePolicyHP,
          keepHPDamage: this.settings.keepHPDamage,
          keepHPTemp: this.settings.keepHPTemp,
          inspiration: this.settings.updatePolicyInspiration,
          hitDie: this.settings.updatePolicyHitDie,
          spellUse: this.settings.updatePolicySpellUse,
        },
      }),
      ...PlayStateReview.itemRows(
        this.pairExistingItems(this.filterItemsByUserSelection() as I5ePCItem[]),
        this.settings.retainDefaults,
      ),
    ];
    if (rows.length === 0) return true;

    const choice = await PlayStateReview.prompt(rows, this.actor.name ?? "");
    if (!choice) return false;
    if (choice.remember) PlayStateReview.rememberChoices(rows, choice.decisions);
    this.playStateDecisions = choice.decisions;
    logger.debug("Play-state review decisions", choice);
    return true;
  }

  /** Applies the character-level play-state review choices to the parsed character. */
  applyActorPlayStateDecisions() {
    const decisions = this.playStateDecisions;
    if (!decisions) return;
    const attributes = this.result.character.system.attributes;
    const originalAttributes = this.actorOriginal.system.attributes;
    if (attributes && decisions["actor:inspiration"]) {
      attributes.inspiration = originalAttributes?.inspiration ?? false;
    }
    if (attributes && decisions["actor:death"] && originalAttributes?.death) {
      attributes.death = foundry.utils.mergeObject(attributes.death ?? {}, {
        success: originalAttributes.death.success ?? 0,
        failure: originalAttributes.death.failure ?? 0,
      });
    }
    for (const klass of this.result.classes) {
      if (klass.type !== "class" || !decisions[`actor:hd:${klass.name}`] || !klass.system.hd) continue;
      const originalKlass = (this.actorOriginal.items ?? []).find(
        (original) => original.name === klass.name && original.type === "class",
      ) as I5eClassItem | undefined;
      if (originalKlass?.system.hd) klass.system.hd.spent = originalKlass.system.hd.spent;
    }
    // spell slots kept from Foundry are applied by restoreSpellSlotsSpent once the new maximum is prepared
  }

  /**
   * Records the live actor's prepared spell slots; the source data in actorOriginal has no
   * prepared maximum, which is needed to know how many slots were spent.
   */
  captureOriginalSpellSlots() {
    const spells = foundry.utils.getProperty(this.actor, "system.spells") as Record<string, { value?: unknown; max?: unknown }> | undefined;
    this.originalSpellSlots = {};
    for (const [key, slot] of Object.entries(spells ?? {})) {
      if (typeof slot?.value === "number" && typeof slot?.max === "number") {
        this.originalSpellSlots[key] = { value: slot.value, max: slot.max };
      }
    }
  }

  /**
   * Slots left that carry the slots spent in Foundry over to a new maximum: 0 of 2 left
   * re-imported at a maximum of 3 becomes 1 of 3, as spent feature uses do.
   */
  static slotsKeepingSpent(original: IPlayStateSlot, newMax: number): number {
    const spent = Math.max(0, original.max - original.value);
    return Math.max(0, newMax - spent);
  }

  /**
   * Applies spell slots kept from Foundry in the play-state review, as slots spent against the
   * prepared maximum, so a level up that adds a slot leaves it available.
   */
  async restoreSpellSlotsSpent() {
    const decisions = this.playStateDecisions;
    if (!decisions || !this.settings.updatePolicySpellUse) return;
    const spells = foundry.utils.getProperty(this.actor, "system.spells") as Record<string, { max?: unknown }> | undefined;
    const update: Record<string, number> = {};
    for (const [key, original] of Object.entries(this.originalSpellSlots)) {
      const newMax = spells?.[key]?.max;
      if (!decisions[`actor:spell:${key}`] || typeof newMax !== "number") continue;
      update[`system.spells.${key}.value`] = DDBCharacterImporter.slotsKeepingSpent(original, newMax);
    }
    if (Object.keys(update).length === 0) return;
    logger.debug(`Keeping Foundry spent spell slots for ${this.actor.name}`, { original: this.originalSpellSlots, update });
    await this.actor.update(update as unknown as Actor.UpdateInput);
  }

  /**
   * Processes the parsed character into the actor. Resolves false when the import was
   * cancelled from the play-state review, before anything was written.
   */
  async processCharacterData(): Promise<boolean> {
    this.getSettings();
    if (!CONFIG.DDBI.EFFECT_CONFIG.MODULES.configured) {
      CONFIG.DDBI.EFFECT_CONFIG.MODULES.configured = await DDBMacros.configureDependencies();
    }
    this.result = foundry.utils.deepClone(this.ddbCharacter.data);
    this.retainedSpentIds = new Set();
    this.retainedSpentStates = new Map();
    this.playStateDecisions = null;
    this.captureOriginalHP();
    this.captureOriginalSpellSlots();

    if (this.interactive && this.settings.reviewPlayState && !(await this.reviewPlayState())) {
      logger.info(`Import of ${this.actor.name} cancelled from the play-state review`);
      return false;
    }

    // disable active sync
    logger.debug("Disabling dynamic updates for character import");
    const activeUpdateState = this.ddbCharacter.getCurrentDynamicUpdateState();
    await this.ddbCharacter.disableDynamicUpdates();

    let importError: string | null = null;
    try {
      this.importId = foundry.utils.randomID();
      await this.setSafeMidiQolConfig();
      await this.setAtLeastOneHP();
      foundry.utils.setProperty(this.result.character, "flags.ddbimporter.importId", this.importId);
      logger.debug(`Set import ID to ${this.importId} to items`);
      await this.addImportIdToItems();

      // handle active effects
      this.notifier("Calculating Active Effect Changes");
      logger.debug("Calculating Active Effect Changes");
      this.fixUpCharacterEffects();
      await this.preActiveEffects();
      // we need to process the items first to find out if we are ignoring any effects
      logger.debug("Fetching character items for import and clearing current character");
      const items = await this.fetchCharacterItems();
      logger.debug("Processing active effects for import");
      await this.processActiveEffects();

      // update image
      logger.debug("Updating character image if required");
      await this.updateImage();

      // manage updates of basic character data more intelligently
      // revert some data if update not wanted
      logger.debug("Processing character data updates based on user settings");
      if (!this.settings.updatePolicyName) {
        this.result.character.name = this.actorOriginal.name;
        if (this.result.character.prototypeToken) {
          this.result.character.prototypeToken.name = this.actorOriginal.prototypeToken?.name;
        }
      }
      if (!this.settings.updatePolicyHP && this.result.character.system.attributes) {
        this.result.character.system.attributes.hp = this.actorOriginal.system.attributes?.hp;
      }
      if (!this.settings.updatePolicyXP && this.result.character.system.details) {
        this.result.character.system.details.xp = this.actorOriginal.system.details?.xp;
      }
      if (!this.settings.updatePolicyHitDie) {
        this.result.classes = this.result.classes.map((klass) => {
          const originalKlass: I5eClassItem = (this.actorOriginal.items ?? []).find(
            (original) => original.name === klass.name && original.type === "class",
          ) as I5eClassItem;
          if (originalKlass && klass.type === "class" && klass.system.hd && originalKlass.system.hd) {
            klass.system.hd.spent = originalKlass.system.hd.spent;
          }
          return klass;
        });
      }
      if (!this.settings.updatePolicyCurrency) {
        this.result.character.system.currency = this.actorOriginal.system.currency;
      }
      if (!this.settings.updatePolicyBio) {
        const bioUpdates = ["alignment", "appearance", "background", "biography", "bond", "flaw", "ideal", "trait"];
        bioUpdates.forEach((option) => {
          foundry.utils.setProperty(this.result.character, `system.details.${option}`, foundry.utils.getProperty(this.actorOriginal, `system.details.${option}`));
        });
      }
      if (!this.settings.updatePolicySpellUse) {
        this.result.character.system.spells = this.actorOriginal.system.spells;
      }
      if (!this.settings.updatePolicyInspiration && this.result.character.system.attributes) {
        this.result.character.system.attributes.inspiration = this.actorOriginal.system.attributes?.inspiration ?? false;
      }
      this.applyActorPlayStateDecisions();
      if (!this.settings.updatePolicyLanguages && this.result.character.system.traits) {
        this.result.character.system.traits.languages = this.actorOriginal.system.traits?.languages;
      }
      // if resource mode is in disable and not asking, then we use the previous resources
      const resourceFlags = foundry.utils.getProperty(this.result.character, "flags.ddbimporter.resources") as IDDBImporterFlagsResources;
      if (resourceFlags.type === "disable") {
        this.result.character.system.resources = foundry.utils.duplicate(this.actorOriginal.system.resources);
      }

      // flag as having items ids
      const importerFlags = this.result.character.flags?.ddbimporter;
      if (!importerFlags) throw new Error("DDBCharacterImporter: parsed character is missing ddbimporter flags");
      importerFlags.syncItemReady = true;
      importerFlags.syncActionReady = true;
      importerFlags.activeUpdate = false;
      importerFlags.activeSyncSpells = true;
      // remove unneeded flags (used for character parsing)
      if (importerFlags.dndbeyond) {
        importerFlags.dndbeyond.templateStrings = null;
        importerFlags.dndbeyond.characterValues = null;
        importerFlags.dndbeyond.proficiencies = null;
        importerFlags.dndbeyond.proficienciesIncludingEffects = null;
        importerFlags.dndbeyond.effectAbilities = null;
        importerFlags.dndbeyond.abilityOverrides = null;
      }
      foundry.utils.setProperty(this.result.character, "flags.ddb-importer.version", CONFIG.DDBI.version);

      if (this.actorOriginal.flags?.dnd5e?.wildMagic === true) {
        foundry.utils.setProperty(this.result.character, "flags.dnd5e.wildMagic", true);
      }

      // midi fixes
      const actorOnUseMacroName = foundry.utils.getProperty(this.result.character, "flags.midi-qol.onUseMacroName");
      if (!actorOnUseMacroName || actorOnUseMacroName === "") {
        foundry.utils.setProperty(this.result.character, "flags.midi-qol.onUseMacroName", "[postActiveEffects]");
      }

      // copy existing journal
      logger.debug("Copying existing journal notes");
      this.copyExistingJournalNotes();

      // the character update below merges, so existing tools are cleared for the import to replace
      const toolDeletions = DDBToolProficiencies.toolDeletions(
        this.actorOriginal.system.tools,
        this.actorOriginal.flags?.ddbimporter?.dndbeyond?.customTools,
        importerFlags.dndbeyond?.customTools,
      );
      if (Object.keys(toolDeletions).length > 0) {
        logger.debug("Clearing existing tools", toolDeletions);
        await this.actor.update(toolDeletions as unknown as Actor.UpdateInput);
      }

      // basic import
      this.notifier("Updating core character information");
      logger.debug("Character data importing: ", this.result.character);
      await this.actor.update(this.result.character as unknown as Actor.UpdateInput);

      // items import
      logger.debug("Processing character items");
      await this.processCharacterItems(items);
      await this.clampRetainedSpent();

      if (this.settings.activeEffectCopy) {
        logger.debug("Checking existing effects to copy");
        // find effects with a matching name that existed on previous actor
        // and that have a different active state and activate them
        const targetEffects = this.actor.effects.filter((ae: ActiveEffect.Implementation) => {
          const previousEffectDiff = this.actorOriginal.effects?.find(
            (oae) => oae.name === ae.name && oae.disabled !== ae.disabled,
          );
          if (previousEffectDiff) return true;
          return false;
        });
        const updatedEffects: I5eEffectData[] = targetEffects.map((ae: ActiveEffect.Implementation) => {
          return { _id: ae._id ?? undefined, disabled: !ae.disabled };
        });
        await this.actor.updateEmbeddedDocuments("ActiveEffect", updatedEffects as unknown as any);
      }

      const favorites = foundry.utils.deepClone(this.actorOriginal.system.favorites ?? []);
      if (favorites.length > 0) {
        await this.actor.update({ system: { favorites } } as any);
      }

      this.notifier(`Consumption linking...`);
      logger.debug("Linking consumptions...");
      await this.ddbCharacter.autoLinkConsumption();

      // add infusions to actors items
      logger.debug("Creating infused items...");
      const ddbSource = this.ddbCharacter.source;
      if (!ddbSource) throw new Error("DDBCharacterImporter: no DDB character source data available");
      await createInfusedItems(ddbSource.ddb, this.actor);
      await linkSelectedEnchantments(this.actor);

      this.notifier(`Updating conditions...`);
      logger.debug("Updating conditions...");
      await setConditions(this.actor, ddbSource.ddb, this.settings.activeEffectCopy);

      logger.debug("Final hit point adjustments");
      await this.resetHitPoints();
      await this.restoreSpellSlotsSpent();

      this.notifier(`Waiting for item spell copies...`);
      const pendingCasts = await DDBCharacterImporter.settleCachedSpells(this.actor);
      if (pendingCasts.length > 0) {
        logger.warn(`${this.actor.name} has ${pendingCasts.length} cast activities without a cached spell after the import (${pendingCasts.join(", ")})`);
      }

    } catch (error) {
      importError = utils.errorMessage(error);
      logger.error("Error importing character: ", { error, ddbCharacter: this.ddbCharacter, result: this.result });
      if (error instanceof Error) logger.error(error.stack);
      this.notifier("Error importing character, attempting rolling back, see console (F12) for details.", { message: utils.errorMessage(error), isError: true });
      await this.resetActor();
      throw new Error("ImportFailure", {
        cause: error,
      });
    } finally {
      await this.ddbCharacter.updateDynamicUpdates(activeUpdateState);
      await this.restoreMidiQolConfig();
      this.actor.render();
      if (CONFIG.DDBI.DEV.downloadFinalActorJSON) {
        FileHelper.download(JSON.stringify(this.actor._source), `${this.actor.name}-${this.actor.id}.json`, "application/json");
      }
      this.downloadImportCapture(importError);
    }

    await Hooks.callAll<"ddb-importer.characterProcessDataComplete">(
      "ddb-importer.characterProcessDataComplete",
      { actor: this.actor, ddbCharacter: this.ddbCharacter },
    );
    return true;
  }


  /** Fetches the actor's character from DDB and imports it, unless the actor is already importing. */
  async importCharacter({ characterId = null }: { characterId?: string | null } = {}): Promise<boolean> {
    return DDBCharacterImporter.runExclusiveImport(this.actor, this.notifier, () => this.fetchAndImportCharacter({ characterId }));
  }

  /** The import behind importCharacter, without the check for an import already running. */
  async fetchAndImportCharacter({ characterId = null }: { characterId?: string | null } = {}): Promise<boolean> {

    try {
      this.notifier("Getting Character data");
      const derivedCharacterId = characterId ?? this.actor.flags?.ddbimporter?.dndbeyond?.characterId;
      const ddbCharacterOptions = {
        currentActor: this.actor,
        characterId: derivedCharacterId,
        selectResources: true,
        enableCompanions: true,
        ensureFeatureSpellsInCompendium: true,
      };
      const getOptions = {
        syncId: null as string | null,
        localCobaltPostFix: this.actor.id ?? undefined,
      };
      const runResult = await DDBRunContext.runWith({
        keyPostfix: this.actor.id,
        useLocal: foundry.utils.getProperty(this.actor, "flags.ddbimporter.useLocalPatreonKey") as boolean | undefined ?? false,
      }, async () => {
        this.ddbCharacter = new DDBCharacter(ddbCharacterOptions);
        await this.ddbCharacter.getCharacterData(getOptions);
        logger.debug("import.js getCharacterData result", this.ddbCharacter);
        if (utils.getSetting<boolean>("debug-json")) {
          FileHelper.download(JSON.stringify(this.ddbCharacter.source), `${derivedCharacterId}.json`, "application/json");
        }
        if (this.ddbCharacter.source?.success) {
          // begin parsing the character data
          await this.ddbCharacter.process();
          const completed = await this.processCharacterData();
          if (!completed) {
            this.notifier("Import cancelled");
            return false;
          }
          this.notifier("Loading Character data", { message: "Done." });
          logger.debug("Character Load complete", { ddbCharacter: this.ddbCharacter, result: this.result, actor: this.actor, actorOriginal: this.actorOriginal });
          return true;
        }
        // there will be a message here if success is false
        this.notifier(foundry.utils.getProperty(this.ddbCharacter, "source.message"), { isError: true });
        return false;
      });
      if (!runResult) return false;
    } catch (error) {
      switch (utils.errorMessage(error)) {
        case "ImportFailure":
          logger.error("Failure", { ddbCharacter: this.ddbCharacter, result: this.result });
          break;
        case "Forbidden":
          this.notifier("Error retrieving Character: " + error, { message: String(error), isError: true });
          break;
        default:
          logger.error(error);
          if (error instanceof Error) logger.error(error.stack);
          this.notifier("Error processing Character: " + error, { message: String(error), isError: true });
          logger.error("Failure", { ddbCharacter: this.ddbCharacter, result: this.result });
          break;
      }
      return false;
    }
    return true;
  }

  /**
   * Imports a character into an existing actor.
   * `source` replays a saved payload (an import capture or a raw proxy response) instead of
   * fetching the character from DDB.
   */
  static async importCharacter({ actor, notifier, source = null } : {
    actor: TImporterActor;
    notifier?: (title: any, props?: NotifierV1Props) => void;
    source?: unknown;
  }): Promise<boolean> {
    return DDBCharacterImporter.runExclusiveImport(actor, notifier, () => DDBCharacterImporter.importActor({ actor, notifier, source }));
  }

  /** The import behind importCharacter, without the check for an import already running. */
  static async importActor({ actor, notifier, source = null } : {
    actor: TImporterActor;
    notifier?: (title: any, props?: NotifierV1Props) => void;
    source?: unknown;
  }): Promise<boolean> {
    try {
      const actorData = actor.toObject() as unknown as I5ePCData;
      if (!actorData._id) throw new Error("DDBCharacterImporter: actor data is missing an id");
      const characterId = actorData.flags?.ddbimporter?.dndbeyond?.characterId;
      if (!characterId) throw new Error("DDBCharacterImporter: actor is missing a D&D Beyond character id");

      const ddbCharacterOptions = {
        currentActor: actor,
        characterId,
        selectResources: true,
        ensureFeatureSpellsInCompendium: true,
      };
      const getOptions = {
        syncId: null as string | null,
        localCobaltPostFix: actorData._id,
      };
      const ddbCharacter = new DDBCharacter(ddbCharacterOptions);
      ddbCharacter.localSource = source;
      await ddbCharacter.getCharacterData(getOptions);

      logger.debug("import.js importCharacter getCharacterData result", ddbCharacter.source);
      if (ddbCharacter.source?.success) {
        await ddbCharacter.process();
        if (utils.getSetting<boolean>("debug-json")) {
          FileHelper.download(JSON.stringify(ddbCharacter.source), `${characterId}.json`, "application/json");
        }
        // begin parsing the character data

        const importer = new DDBCharacterImporter({
          actorId: actorData._id,
          ddbCharacter,
          notifier,
        });

        await importer.processCharacterData();
        importer.notifier("Loading Character data", { message: "Done." });
        logger.info("Loading Character data");
        return true;
      } else {
        // there will be a message here if success is false
        logger.error("Error Loading Character data", { message: foundry.utils.getProperty(ddbCharacter, "source.message"), ddbCharacter });
        return false;
      }
    } catch (error) {
      switch (utils.errorMessage(error)) {
        case "ImportFailure":
          logger.error("Failure");
          break;
        case "Forbidden":
          logger.error("Error retrieving Character: ", error);
          break;
        default:
          logger.error("Error processing Character: ", error);
          if (error instanceof Error) logger.error(error.stack);
          break;
      }
      return false;
    }
  }

  static async importCharacterById(
    characterId: string | number, notifier: any, folderId: string | null = null, { source = null }: { source?: unknown } = {},
  ) {
    const createData = {
      name: "New Actor",
      type: "character",
      folder: folderId,
      flags: {
        ddbimporter: {
          dndbeyond: {
            characterId: characterId,
            url: `https://www.dndbeyond.com/characters/${characterId}`,
          },
        },
      },
    };
    // fvtt-types Actor.Implementation does not carry the ddbimporter flag shape,
    // so cast the freshly created actor to the importer view of it
    const actor = await Actor.create(createData as unknown as Actor.CreateInput) as unknown as TImporterActor;

    const result = await DDBCharacterImporter.importCharacter({ actor, notifier, source });
    return result;
  }

}
