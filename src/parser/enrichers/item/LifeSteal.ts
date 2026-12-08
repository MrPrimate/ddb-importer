import { CompendiumHelper, DDBCompendiumFolders, DDBItemImporter, logger, utils } from "../../../lib/_module";
import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity, itemActivityId } from "./_ItemActivities";

/**
 * Life-Steal (Obojima: Tales from the Tall Grass): as an action you uncork it at a creature within 10
 * feet, which takes 3d6 Necrotic damage, and the potion becomes a healing elixir: whoever drinks it
 * regains Hit Points equal to that damage.
 *
 * Uncork runs a macro (macros/items/lifeSteal.js) that rolls the damage card, adds a Life-Steal
 * Healing Potion to the inventory healing the rolled total, and takes the bottle off the stack. The
 * activity spends nothing: dnd5e would delete the last bottle before the macro runs. The healing
 * potion is written to the items compendium on import, taking the Drink heal built here (and removed
 * from Life-Steal), and the macro copies it; without the compendium copy the macro builds its own.
 */
export default class LifeSteal extends DDBEnricherData {

  static POTION_NAME = "Life-Steal Healing Potion";

  static DRINK = "Drink";

  static handlerOptions = {
    filterDuplicates: false,
    deleteBeforeUpdate: false,
    matchFlags: ["lifeStealPotion"],
    useCompendiumFolders: true,
    indexFilter: {
      fields: ["name", "flags.ddbimporter"],
    },
  };

  /** What the macro rolls and creates; `potionUuid` is filled in once the compendium copy exists. */
  static macroParameters(potionUuid = ""): string {
    return JSON.stringify({
      damage: "3d6",
      damageType: "necrotic",
      potionName: LifeSteal.POTION_NAME,
      potionUuid,
    });
  }

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.DDBMACRO;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Uncork",
      activationType: "action",
      activationCondition: "Point the potion at the creature: the macro rolls the Necrotic damage and swaps this bottle for a Life-Steal Healing Potion that heals the damage dealt",
      overrideActivation: true,
      rangeType: "ft",
      rangeValue: 10,
      overrideRange: true,
      targetType: "creature",
      targetCount: "1",
      overrideTarget: true,
      noTemplate: true,
      noConsumeTargets: true,
      data: {
        macro: {
          name: "Uncork",
          function: "ddb.item.lifeSteal",
          visible: false,
          parameters: LifeSteal.macroParameters(),
        },
        duration: { value: "", units: "inst", special: "", override: true },
      } as Partial<I5eActivity>,
    };
  }

  /** The healing potion's drink, moved onto it in cleanup; the macro sets the heal to the rolled damage. */
  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemActivity(LifeSteal.DRINK, DDBEnricherData.ACTIVITY_TYPES.HEAL, {
        activationType: "bonus",
        noConsumeTargets: false,
        addItemConsume: true,
        rangeType: "touch",
        overrideRange: true,
        targetType: "creature",
        targetCount: "1",
        data: {
          healing: DDBEnricherData.basicDamagePart({ customFormula: "0", types: ["healing"] }),
          duration: { value: "", units: "inst", special: "", override: true },
        } as Partial<I5eActivity>,
      }, { generateHealing: true }),
    ];
  }

  /** The healing potion the macro copies, carrying the Drink heal. */
  potionItem(drinkId: string, drink: I5eActivity): I5eConsumableItem {
    const name = LifeSteal.POTION_NAME;
    return {
      _id: utils.namedIDStub(name, { prefix: "ls" }),
      name,
      type: "consumable",
      img: this.data.img,
      system: {
        activities: { [drinkId]: drink },
        description: {
          value: "<p>An uncorked Life-Steal potion, now a healing elixir: a creature that drinks it regains Hit Points equal to the Necrotic damage the potion dealt.</p>",
          chat: "",
        },
        identifier: utils.referenceNameString(name),
        source: foundry.utils.deepClone(this.data.system.source),
        uses: { spent: 0, max: "1", autoDestroy: true, recovery: [] },
        identified: true,
        quantity: 1,
        weight: foundry.utils.deepClone(this.data.system.weight),
        rarity: this.data.system.rarity,
        properties: ["mgc"],
        type: { value: "potion", subtype: "" },
      },
      effects: [],
      flags: {
        ddbimporter: {
          is2014: this.is2014,
          is2024: this.is2024,
          lifeStealPotion: true,
        },
      },
    } as unknown as I5eConsumableItem;
  }

  /** Write the healing potion to the items compendium and return its uuid. */
  async writePotion(potion: I5eConsumableItem): Promise<string> {
    // the importer unlocks the pack to write it
    const pack = CompendiumHelper.getCompendiumType("items", false);
    const wasLocked = pack?.locked ?? false;
    try {
      return await this.writeUnlocked(potion);
    } finally {
      if (wasLocked && !pack?.locked) await pack?.configure({ locked: true });
    }
  }

  async writeUnlocked(potion: I5eConsumableItem): Promise<string> {
    const folders = new DDBCompendiumFolders("items");
    await folders.loadCompendium("items");
    await folders.addCompendiumFolderIds([potion]);
    const updateBool = foundry.utils.getProperty(this.ddbParser?.ddbCharacter ?? {}, "updateCompendiumItems") as boolean | undefined
      ?? this.ddbParser?.ddbCharacter?.forceCompendiumUpdate
      ?? utils.getSetting<boolean>("character-update-policy-update-add-features-to-compendiums");
    // add-only: the DEV delete-all-before-update option must never empty the pack for one potion
    const { matchFlags, deleteBeforeUpdate, useCompendiumFolders, indexFilter } = LifeSteal.handlerOptions;
    const writer = new DDBItemImporter<I5eConsumableItem>("items", [potion], {
      matchFlags, deleteBeforeUpdate, useCompendiumFolders, indexFilter, allowDeleteAll: false,
    });
    const handler = await DDBItemImporter.buildHandler("items", [potion], updateBool, LifeSteal.handlerOptions, writer);
    // an existing copy under another id (a moved pack) is matched by its flag and kept; the macro
    // still checks the flag and the heal before it uses it
    return handler.compendiumIndex?.find((entry) => entry._id === potion._id)?.uuid
      ?? handler.compendiumIndex?.find((entry) => foundry.utils.getProperty(entry, "flags.ddbimporter.lifeStealPotion") === true)?.uuid
      ?? "";
  }

  /**
   * The potion's uuid per items compendium, written once a session: every Life-Steal parse,
   * character imports included, would otherwise rewrite the same stub. A failed write is retried.
   */
  static POTIONS_WRITTEN = new Map<string, Promise<string>>();

  override async cleanup(): Promise<void> {
    const activities = this.data.system.activities as Record<string, I5eActivity>;
    const drinkId = itemActivityId(LifeSteal.DRINK);
    const drink = activities[drinkId];
    if (!drink) return;
    delete activities[drinkId];

    const compendium = CompendiumHelper.getCompendiumType("items", false);
    if (!compendium || !game.user?.isGM) return;
    const key = compendium.metadata.id;
    try {
      let written = LifeSteal.POTIONS_WRITTEN.get(key);
      // a pack emptied since (a munch rebuilding it) has lost the potion: write it again
      if (written && !compendium.index.has((await written).split(".").pop() ?? "")) written = undefined;
      if (!written) {
        written = this.writePotion(this.potionItem(drinkId, drink));
        LifeSteal.POTIONS_WRITTEN.set(key, written);
      }
      const uuid = await written;
      if (!uuid) LifeSteal.POTIONS_WRITTEN.delete(key);
      const uncork = Object.values(activities).find((activity) => activity.type === DDBEnricherData.ACTIVITY_TYPES.DDBMACRO);
      if (uuid && uncork) foundry.utils.setProperty(uncork, "macro.parameters", LifeSteal.macroParameters(uuid));
    } catch (error) {
      LifeSteal.POTIONS_WRITTEN.delete(key);
      logger.warn(`${LifeSteal.POTION_NAME}: the compendium copy could not be written, the macro builds its own`, error);
    }
  }

}
