import { DDBCompendiumFolders, DDBItemImporter, CompendiumHelper, utils } from "../../../lib/_module";
import DDBEnricherData from "../data/DDBEnricherData";
import { endSpellChanges } from "./_SelfEnchantSpell";
import { selfEnchant } from "../data/ActivityShapes";

interface IShadowBladeVariant {
  tier: string;
  minSlot: number;
  maxSlot: number;
  number: number;
}

export default class ShadowBlade extends DDBEnricherData {
  // assigned at the start of cleanup()/generateShadowBlades() before any read
  handler!: DDBItemImporter<I5eInventoryItem>;
  compendiumFolders!: DDBCompendiumFolders;
  shadowBlades: I5eWeaponItem[] = [];

  static VARIANTS: IShadowBladeVariant[] = [
    { tier: "2d8", minSlot: 2, maxSlot: 2, number: 2 },
    { tier: "3d8", minSlot: 3, maxSlot: 4, number: 3 },
    { tier: "4d8", minSlot: 5, maxSlot: 6, number: 4 },
    { tier: "5d8", minSlot: 7, maxSlot: 9, number: 5 },
  ];

  static handlerOptions = {
    filterDuplicates: false,
    deleteBeforeUpdate: false,
    // add-only: a character import must never let the DEV delete-all option empty the pack
    allowDeleteAll: false,
    matchFlags: ["is2014", "is2024", "shadowBlade", "shadowBladeTier"],
    useCompendiumFolders: true,
    indexFilter: {
      fields: [
        "name",
        "flags.ddbimporter",
        "system.source.rules",
      ],
    },
  };

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.ENCHANT;
  }

  override get activity(): IDDBActivityData {
    return {
      targetType: "self",
      data: {
        name: "Cast",
        enchant: selfEnchant(),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    const compendium = CompendiumHelper.getCompendiumType("items", false);
    if (!compendium) return [];
    const compendiumId = compendium?.metadata?.id;
    return ShadowBlade.VARIANTS.map((v) => {
      const itemName = `Shadow Blade (${v.tier})`;
      const itemId = utils.namedIDStub(itemName, {
        prefix: "sb",
        postfix: v.tier,
      });
      const uuid = `Compendium.${compendiumId}.Item.${itemId}`;

      return {
        name: `Wielding Shadow Blade (${v.tier})`,
        type: "enchant",
        activitiesMatch: ["Cast"],
        changes: endSpellChanges("activities[enchant]", "Dismiss Shadow Blade"),
        data: {
          flags: {
            ddbimporter: {
              effectIdLevel: {
                min: v.minSlot,
                max: v.maxSlot,
              },
              itemRiders: [uuid],
            },
          },
        },
      };
    });
  }

  getShadowBladeWeapon(variant: IShadowBladeVariant): I5eWeaponItem {
    const itemName = `Shadow Blade (${variant.tier})`;
    const data: DeepPartial<I5eWeaponItem> = {
      "_id": utils.namedIDStub(itemName, {
        prefix: "sb",
        postfix: variant.tier,
      }),
      "name": itemName,
      "type": "weapon",
      "img": "icons/weapons/swords/sword-flanged-lightning.webp",
      "system": {
        "identifier": utils.referenceNameString(itemName),
        "description": {
          "value": `<p>A magical sword of solidified gloom conjured by the <em>Shadow Blade</em> spell. Deals ${variant.tier} psychic damage on a hit. Use this variant when casting Shadow Blade with a spell slot of level ${variant.minSlot}${variant.minSlot === variant.maxSlot ? "" : `-${variant.maxSlot}`}.</p>`,
          "chat": "",
        },
        "source": {
          "revision": 1,
          "rules": this.is2014 ? "2014" : "2024",
        },
        "identified": true,
        "quantity": 1,
        "equipped": true,
        "proficient": true,
        "properties": ["fin", "lgt", "thr", "mgc"],
        "type": {
          "value": "simpleM",
          "baseItem": "",
        },
        "range": {
          "value": 20,
          "long": 60,
          "units": "ft",
        },
        "damage": {
          "base": {
            "number": variant.number,
            "denomination": 8,
            "types": ["psychic"],
            "bonus": "",
          },
        },
        // "attack": {
        //   "ability": "",
        // },
      },
      "effects": [],
      "flags": {
        "ddbimporter": {
          "is2014": this.is2014,
          "is2024": this.is2024,
          "isSpellItem": true,
          "spellName": "Shadow Blade",
          "shadowBlade": true,
          "shadowBladeTier": variant.tier,
        },
      },
    };
    return data as unknown as I5eWeaponItem;
  }

  async importShadowBlades() {
    const updateBool = foundry.utils.getProperty(this.ddbParser?.ddbCharacter ?? {}, "updateCompendiumItems") as boolean | undefined
      ?? this.ddbParser?.ddbCharacter?.forceCompendiumUpdate
      ?? utils.getSetting<boolean>("character-update-policy-update-add-features-to-compendiums");

    const handler = await DDBItemImporter.buildHandler(
      "spells",
      this.shadowBlades,
      updateBool,
      ShadowBlade.handlerOptions,
      this.handler,
    );
    await handler.buildIndex(ShadowBlade.handlerOptions.indexFilter);
  }

  async generateShadowBlades() {
    this.compendiumFolders = new DDBCompendiumFolders("items");
    await this.compendiumFolders.loadCompendium("items");

    for (const variant of ShadowBlade.VARIANTS) {
      this.shadowBlades.push(this.getShadowBladeWeapon(variant));
    }

    await this.compendiumFolders.createSpellFoldersForItemDocuments(this.shadowBlades);
    await this.compendiumFolders.addCompendiumFolderIds(this.shadowBlades);
    await this.importShadowBlades();
  }

  linkUpItemUUIDs() {
    const links: string[] = [];
    for (const blade of this.shadowBlades) {
      const uuid = this.handler.compendiumIndex?.find((e: TIndexEntry) => e._id === blade._id)?.uuid
        ?? this.handler.compendiumIndex?.find((e: TIndexEntry) =>
          foundry.utils.getProperty(e, "name") === blade.name
          && foundry.utils.getProperty(e, "flags.ddbimporter.is2014") === blade.flags?.ddbimporter?.is2014,
        )?.uuid;
      if (!uuid) continue;
      const variant = ShadowBlade.VARIANTS.find((v) => v.tier === blade.flags?.ddbimporter?.shadowBladeTier);
      const slotRange = variant && variant.minSlot === variant.maxSlot
        ? `slot ${variant.minSlot}`
        : `slots ${variant?.minSlot}-${variant?.maxSlot}`;
      links.push(`@UUID[${uuid}]{${blade.name}} (${slotRange})`);
    }

    if (links.length === 0) return;

    const description = this.data.system.description.value ?? "";
    const linkBlock = `<p><strong>Conjured Weapon Variants:</strong> ${links.join(", ")}.</p>`;

    if (description.includes("Conjured Weapon Variants:")) {
      const replaced = description.replace(
        /<p><strong>Conjured Weapon Variants:<\/strong>.*?<\/p>/,
        linkBlock,
      );
      foundry.utils.setProperty(this.data, "system.description.value", replaced);
    } else {
      foundry.utils.setProperty(this.data, "system.description.value", `${description}${linkBlock}`);
    }
  }

  override async cleanup() {
    // without a configured items compendium (e.g. the test environment) the
    // variant weapons cannot be generated or linked
    if (!CompendiumHelper.getCompendiumType("items", false)) return;
    this.handler = new DDBItemImporter<I5eInventoryItem>("items", [], ShadowBlade.handlerOptions);
    if (game.user.isGM) await this.generateShadowBlades();
    this.linkUpItemUUIDs();
  }
}
