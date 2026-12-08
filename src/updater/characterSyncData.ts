import utils from "../lib/Utils";

/**
 * Pure data extraction and payload-shaping helpers for the DDB character sync
 * (src/updater/character.ts). Everything here computes values from actor/item
 * data without touching the network, settings, or notifications - keep it that
 * way, this module is the unit-testable half of the updater.
 */

// DDB container entity type ids. The character itself acts as the default
// container for inventory; party (group actor) inventories use their own id.
export const CHARACTER_CONTAINER_ENTITY_TYPE_ID = 1581111423;
export const PARTY_CONTAINER_ENTITY_TYPE_ID = 618115330;

export function getCharacterId(actor: TSyncCharacterActor): string {
  const characterId = actor.flags.ddbimporter?.dndbeyond?.characterId;
  if (!characterId) {
    throw new Error(`Actor ${actor.name} is missing a D&D Beyond character id, please re-import the character`);
  }
  return characterId;
}

export function getContainerItems(actor: TSyncCharacterActor): TImporterItem[] {
  const characterId = parseInt(getCharacterId(actor));
  return actor.items
    .filter((item: TImporterItem) =>
      foundry.utils.hasProperty(item, "flags.ddbimporter.id")
      && foundry.utils.getProperty(item, "flags.ddbimporter.containerEntityId") === characterId
      && !foundry.utils.getProperty(item, "flags.ddbimporter.ignoreItemImport")
      && !foundry.utils.getProperty(item, "system.container"),
    );
}

export function setDefaultActorContainerFlags(actor: TSyncCharacterActor, item: I5eItemData) {
  const characterId = getCharacterId(actor);
  foundry.utils.setProperty(item, "flags.ddbimporter.containerEntityId", parseInt(characterId));
  foundry.utils.setProperty(item, "flags.ddbimporter.containerEntityTypeId", CHARACTER_CONTAINER_ENTITY_TYPE_ID);
}

export function setContainerDetails(
  actor: TSyncCharacterActor,
  item: I5eItemData,
  containerItems: TImporterItem[] | null = null,
): I5eItemData {
  if (!("container" in item.system)) {
    setDefaultActorContainerFlags(actor, item);
    return item;
  }

  const ddbContainers = containerItems ?? getContainerItems(actor);

  const containerId = item.system.container;
  const containerItem = containerId
    ? ddbContainers.find((container) => container._id === containerId)
    : null;

  if (containerItem) {
    const containerId = foundry.utils.getProperty(containerItem, "flags.ddbimporter.id");
    const containerEntityTypeId = foundry.utils.getProperty(containerItem, "flags.ddbimporter.entityTypeId");
    foundry.utils.setProperty(item, "flags.ddbimporter.containerEntityId", containerId);
    foundry.utils.setProperty(item, "flags.ddbimporter.containerEntityTypeId", containerEntityTypeId);
    return item;
  }

  const existingTypeId = parseInt(foundry.utils.getProperty(item, "flags.ddbimporter.containerEntityTypeId") as string);
  if (existingTypeId === PARTY_CONTAINER_ENTITY_TYPE_ID) {
    return item;
  }

  setDefaultActorContainerFlags(actor, item);
  return item;
}

/**
 * Whether an item that spends its own stack can fill it again (the 2024 Ball Bearings' Recover gives a
 * bag back). Its empty stack stays on DDB at quantity 0, as dynamic sync leaves it, so the quantity
 * sync can raise it again rather than name an inventory row the removal deleted.
 */
export function restoresOwnQuantity(item: I5eItemData): boolean {
  const system = item.system as unknown as { identifier?: string; activities?: Record<string, I5eActivityBase> };
  // the target names the stack by identifier until dnd5e links it, then by the item's id
  const own = [system.identifier, item._id].filter((key): key is string => Boolean(key));
  return Object.values(system.activities ?? {}).some((activity) =>
    foundry.utils.getProperty(activity, "flags.ddbimporter.ownMaterial") === true
    && (activity.consumption?.targets ?? []).some((target) => target.type === "material"
      && own.includes(`${target.target ?? ""}`) && `${target.value ?? ""}`.trim().startsWith("-")));
}

export function getFoundryItems(actor: TSyncCharacterActor): I5eItemData[] {
  const ddbContainers = getContainerItems(actor);

  const actorItems: I5eItemData[] = [];
  for (const rawItem of (foundry.utils.duplicate(actor.items) as unknown as I5eItemData[])) {
    if (rawItem.flags.ddbimporter?.ignoreItemUpdate ?? false) continue;
    // don't return update ignored items
    const ownedItem = rawItem._id ? actor.items.get(rawItem._id) : undefined;
    if (!ownedItem) continue;
    const item = ownedItem.toObject() as unknown as I5eItemData;
    actorItems.push(setContainerDetails(actor, item, ddbContainers));
  }
  return actorItems;
}

/** The DDB inventory ids of parsed DDB inventory items, as numbers. */
export function getDDBInventoryIds(ddbItems: I5eItemData[]): Set<number> {
  const ids = new Set<number>();
  for (const item of ddbItems) {
    const id = Number(item.flags.ddbimporter?.id);
    if (id) ids.add(id);
  }
  return ids;
}

export function getCustomItemDescription(text: string) {
  return utils.stripHtml(text).substring(0, 2055);
}

export function getCurrencyValue(actor: TSyncCharacterActor) {
  const coins = actor.system.currency ?? {};
  return {
    pp: Number.isInteger(coins.pp) ? coins.pp : 0,
    gp: Number.isInteger(coins.gp) ? coins.gp : 0,
    ep: Number.isInteger(coins.ep) ? coins.ep : 0,
    sp: Number.isInteger(coins.sp) ? coins.sp : 0,
    cp: Number.isInteger(coins.cp) ? coins.cp : 0,
  };
}

export function getValidContainer(actor: TSyncCharacterActor, containerEntityId: number | string) {
  if (!containerEntityId) return undefined;
  if (parseInt(String(containerEntityId)) === parseInt(getCharacterId(actor))) return true;
  const containers = actor.items.filter((i) =>
    foundry.utils.getProperty(i, "flags.ddbimporter.dndbeyond.isContainer") === true,
  );
  return containers.find((c) => parseInt(foundry.utils.getProperty(c, "flags.ddbimporter.id") as string) === parseInt(String(containerEntityId)));
}

export interface IGenerateItemsToAddResult {
  containerEntityId: number;
  containerEntityTypeId: number;
  entityId: number;
  entityTypeId: number;
  quantity: number;
}

/**
 * Splits items to add to D&D Beyond into equipment/add payloads (items with a DDB definition) and
 * custom items.
 *
 * DDB rejects a whole equipment/add batch when one entry names a container it does not hold, so
 * when `ddbContainerIds` (the DDB inventory ids currently on the character) is given, an item whose
 * Foundry container is not among them is added to the character instead. That happens when the
 * container is being added in the same batch, or its DDB id is stale. The equipment status sync
 * moves it into the container once the container has a DDB id.
 *
 * @param actor the synced character
 * @param itemsToAdd the Foundry items to add
 * @param ddbContainerIds DDB inventory ids on the character, omitted to trust the Foundry flags
 * @returns the items, the equipment/add payloads, and the items to add as custom items
 */
export function generateItemsToAdd<T extends I5eInventoryItem>(
  actor: TSyncCharacterActor,
  itemsToAdd: T[],
  ddbContainerIds: Set<number> | null = null,
) {
  const results: {
    items: T[];
    toAdd: IGenerateItemsToAddResult[];
    custom: T[];
  } = {
    items: [],
    toAdd: [],
    custom: [],
  };

  const characterId = parseInt(getCharacterId(actor));

  for (let i = 0; i < itemsToAdd.length; i++) {
    const item = itemsToAdd[i];
    if (item.flags.ddbimporter?.definitionId && item.flags.ddbimporter?.definitionEntityTypeId) {
      // was hasProperty, which passed a boolean and made the lookup always miss
      const foundryContainer = getValidContainer(actor, foundry.utils.getProperty(item, "flags.ddbimporter.containerEntityId") as number | string);
      const containerItem = foundryContainer && foundryContainer !== true && ddbContainerIds
        && !ddbContainerIds.has(parseInt(foundry.utils.getProperty(foundryContainer, "flags.ddbimporter.id") as string))
        ? true
        : foundryContainer;
      // getValidContainer returns true when the container is the character itself
      const containerEntityId = containerItem && containerItem !== true
        ? parseInt(foundry.utils.getProperty(containerItem, "flags.ddbimporter.id") as string)
        : characterId;
      const containerEntityTypeId = containerItem && containerItem !== true && containerEntityId !== characterId
        ? parseInt(foundry.utils.getProperty(containerItem, "flags.ddbimporter.entityTypeId") as string)
        : CHARACTER_CONTAINER_ENTITY_TYPE_ID;
      results.toAdd.push({
        containerEntityId,
        containerEntityTypeId,
        entityId: parseInt(String(item.flags.ddbimporter.definitionId)),
        entityTypeId: parseInt(String(item.flags.ddbimporter.definitionEntityTypeId)),
        quantity: parseInt(String(item.system.quantity)),
      });
    } else {
      results.custom.push(item);
    }
    results.items.push(item);
  }
  return results;
}

/**
 * Whether the character was in a D&D Beyond campaign at its last import. The campaign comes from
 * the character's own DDB data, not the module's campaign setting: DDB broadcasts each character
 * update to the game log of the campaign the character belongs to.
 */
export function hasDDBCampaign(actor: TSyncCharacterActor | TImporterActor): boolean {
  return Number.isInteger(foundry.utils.getProperty(actor, "flags.ddbimporter.dndbeyond.campaign.id"));
}

/**
 * Whether changes to this actor are dynamically synced to D&D Beyond: dynamic updates are switched
 * on for the actor and the character is in a DDB campaign.
 */
export function isDynamicSyncActor(actor: TSyncCharacterActor | TImporterActor | null | undefined): boolean {
  if (!actor) return false;
  return foundry.utils.getProperty(actor, "flags.ddbimporter.activeUpdate") === true && hasDDBCampaign(actor);
}
