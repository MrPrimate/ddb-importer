// Life-Steal (Obojima: Tales from the Tall Grass): uncorked at a creature, the potion deals its
// Necrotic damage and becomes a healing elixir that restores Hit Points equal to that damage.
//
// The macro rolls the damage card (dnd5e's own, with its apply controls, from a damage activity on a
// clone of the potion; the real item is never changed), adds a healing potion to the inventory that
// heals the rolled total, and takes the uncorked bottle off the stack, deleting the item with the
// last one. The healing potion is the importer's compendium copy (potionUuid) when it can be read,
// otherwise one built here.
//
// scope.parameters (JSON): damage (formula), damageType, potionName, potionUuid.

const isSimpleDDBMacro = scope && foundry.utils.getProperty(scope, "flags.ddb-importer.ddbMacroFunction");

if (!isSimpleDDBMacro) {
  console.error("Not a DDB Simple Macro call, exiting");
  return;
}

if (!actor || !item) {
  ui.notifications.error("Life-Steal: the macro needs the potion's actor and item.");
  return;
}

function readParameters() {
  if (!scope.parameters) return {};
  if (typeof scope.parameters === "object") return scope.parameters;
  try {
    return JSON.parse(scope.parameters);
  } catch {
    return {};
  }
}

const parameters = readParameters();
const damage = parameters.damage ?? "3d6";
const damageType = parameters.damageType ?? "necrotic";
const potionName = parameters.potionName ?? "Life-Steal Healing Potion";

// One conversion per bottle at a time on this client: a second click while the first is rolling
// would otherwise make two potions from one bottle.
const running = (globalThis.DDBImporterLifeSteal ??= new Set());
if (running.has(item.uuid)) return;
running.add(item.uuid);
try {
  await uncork();
} finally {
  running.delete(item.uuid);
}

async function uncork() {
  if (!actor.items.get(item.id)) return;
  // Roll through a stand-in damage activity on a clone, so the card is a native damage message. The
  // clone takes an id of its own: dnd5e records the last damage type on an item the actor holds, and
  // with the bottle's id that write would land on the real stack.
  const activityId = foundry.utils.randomID();
  const clone = item.clone({
    _id: foundry.utils.randomID(),
    [`system.activities.${activityId}`]: {
      _id: activityId,
      type: "damage",
      name: "Uncork",
      damage: { parts: [{ custom: { enabled: true, formula: damage }, types: [damageType] }] },
    },
  }, { keepId: true });
  // the card names the targets the activity was used on, not whatever is targeted when the roll lands
  const messageData = { flavor: `${item.name}: Uncork` };
  const TargetsField = dnd5e.dataModels?.chatMessage?.fields?.TargetsField;
  if (Array.isArray(scope.targetUuids) && TargetsField?.getDescriptors) {
    const targetTokens = scope.targetUuids.map((uuid) => fromUuidSync(uuid)).filter((token) => token?.actor);
    messageData.system = { targets: TargetsField.getDescriptors(targetTokens) };
  }
  const rolls = await clone.system.activities.get(activityId).rollDamage({}, { configure: false }, { data: messageData });
  if (!rolls?.length) return;
  const total = rolls.reduce((sum, roll) => sum + (roll.total ?? 0), 0);

  // the importer's compendium copy, only while it is still the flagged potion with a heal to set
  async function compendiumPotion() {
    if (!parameters.potionUuid) return null;
    try {
      const potion = await fromUuid(parameters.potionUuid);
      if (!potion || !foundry.utils.getProperty(potion, "flags.ddbimporter.lifeStealPotion")) return null;
      if (!potion.system.activities?.some((activity) => activity.type === "heal")) return null;
      return game.items.fromCompendium(potion);
    } catch {
      return null;
    }
  }

  // the compendium copy's own data, else a potion with the same heal
  function builtPotion() {
    const drinkId = foundry.utils.randomID();
    return {
      name: potionName,
      type: "consumable",
      img: item.img,
      system: {
        type: { value: "potion", subtype: "" },
        description: {
          value: "<p>An uncorked Life-Steal potion, now a healing elixir: a creature that drinks it regains Hit Points equal to the Necrotic damage the potion dealt.</p>",
        },
        quantity: 1,
        uses: { spent: 0, max: "1", autoDestroy: true, recovery: [] },
        properties: ["mgc"],
        activities: {
          [drinkId]: {
            _id: drinkId,
            type: "heal",
            name: "Drink",
            activation: { type: "bonus", value: 1 },
            consumption: { targets: [{ type: "itemUses", target: "", value: "1" }] },
            range: { units: "touch" },
            target: { affects: { type: "creature", count: "1" } },
            healing: { custom: { enabled: true, formula: "0" }, types: ["healing"] },
          },
        },
      },
      flags: { ddbimporter: { lifeStealPotion: true } },
    };
  }

  const potion = (await compendiumPotion()) ?? builtPotion();
  delete potion._id;
  delete potion.folder;
  potion.system.description ??= {};
  potion.system.quantity = 1;
  foundry.utils.setProperty(potion, "flags.ddbimporter.lifeStealHealing", total);
  for (const activity of Object.values(potion.system.activities ?? {})) {
    if (activity.type !== "heal") continue;
    activity.healing = { ...(activity.healing ?? {}), custom: { enabled: true, formula: `${total}` }, types: ["healing"] };
  }
  potion.system.description.value = `${potion.system.description.value ?? ""}<p><strong>Heals ${total} Hit Points.</strong></p>`;

  // the bottle may have gone while the card rolled (used up elsewhere, or deleted)
  const bottle = actor.items.get(item.id);
  if (!bottle) {
    ui.notifications.warn(`${item.name}: the bottle is gone, so no ${potionName} was made.`);
    return;
  }

  const [created] = await actor.createEmbeddedDocuments("Item", [potion]);
  if (!created) {
    ui.notifications.warn(`${item.name}: the ${potionName} could not be created, so the bottle is kept.`);
    return;
  }

  // a bottle that cannot be spent takes its potion back, so one bottle never makes two
  try {
    const quantity = bottle.system.quantity ?? 1;
    const spent = quantity > 1 ? await bottle.update({ "system.quantity": quantity - 1 }) : await bottle.delete();
    if (!spent) throw new Error("the bottle was not spent");
  } catch (error) {
    const removed = await created.delete().catch(() => null);
    ui.notifications.warn(removed
      ? `${item.name}: the bottle could not be spent, so the ${potionName} was taken back.`
      : `${item.name}: neither the bottle nor the new ${potionName} could be removed: delete one of them by hand.`);
    console.error(error);
    return;
  }

  ui.notifications.info(`${item.name}: the ${potionName} heals ${total} Hit Points.`);
}
