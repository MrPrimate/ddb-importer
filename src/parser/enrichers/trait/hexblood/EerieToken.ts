import DDBEnricherData from "../../data/DDBEnricherData";
import { DDBCompendiumFolders, DDBItemImporter, utils, CompendiumHelper } from "../../../../lib/_module";


export default class EerieToken extends DDBEnricherData {
  // assigned at the start of cleanup()/generateToken() before any read
  handler!: DDBItemImporter;
  compendiumFolders!: DDBCompendiumFolders;
  tokens: I5eLootItem[] = [];

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.ENCHANT;
  }

  override get activity(): IDDBActivityData | null {
    return {
      name: "Create Eerie Token",
      activationType: "bonus",
      targetType: "self",
      addItemConsume: true,
      data: {
        enchant: {
          self: true,
        },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: {
          name: "Distant Message",
          type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
        },
        overrides: {
          activationType: "action",
          overrideActivation: true,
          noConsumeTargets: true,
          data: {
            _id: "eerDistantMessag",
            img: "systems/dnd5e/icons/svg/trait-languages.svg",
            duration: {
              override: true,
              units: "inst",
            },
            range: {
              override: true,
              value: "10",
              units: "mi",
            },
            target: {
              "affects": {
                "choice": false,
                "type": "creature",
                "count": "1",
                "special": "The Token Bearer",
              },
            },
          },
        },
      },
      {
        init: {
          name: "Remote Viewing",
          type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
        },
        overrides: {
          activationType: "action",
          noConsumeTargets: true,
          data: {
            _id: "eerRemoteViewing",
            duration: {
              override: true,
              value: "1",
              units: "minute",
            },
            range: {
              override: true,
              value: "10",
              units: "mi",
            },
            target: {
              "affects": {
                "choice": false,
                "type": "object",
                "count": "1",
                "special": "The Token",
              },
            },
          },
        },
      },
    ];
  }

  override get override(): IDDBOverrideData | null {
    // The species action lives in the race bucket. 2014 ships three separate actions with no
    // limited use, so its once-per-long-rest token is stated here.
    const uses: I5eSystemLimitedUses = this.is2014
      ? { max: "1", recovery: [{ period: "lr", type: "recoverAll", formula: undefined }] }
      : this._getGeneratedUses({
        type: "race",
        name: "Eerie Token",
      });
    return {
      uses,
    };
  }

  override get effects(): IDDBEffectHint[] {
    const compendium = CompendiumHelper.getCompendiumType("traits");
    if (!compendium) return [];
    const compendiumId = compendium?.metadata?.id;

    const itemName = `Create Eerie Token`;
    const itemId = utils.namedIDStub(itemName, {
      prefix: "eer",
    });
    const uuid = `Compendium.${compendiumId}.Item.${itemId}`;
    return [
      {
        name: `Eerie Token Created`,
        type: "enchant",
        activitiesMatch: ["Create Eerie Token"],
        changes: [
          DDBEnricherData.ChangeHelper.overrideChange("{} (Created)", 1, "name"),
          DDBEnricherData.ChangeHelper.overrideChange("Destroy Token", 1, "activities[enchant].name"),
          DDBEnricherData.ChangeHelper.overrideChange("longRest", 1, "activities[enchant].activation.type"),
          DDBEnricherData.ChangeHelper.overrideChange("[]", 1, "activities[enchant].consumption.targets"),
        ],
        data: {
          flags: {
            ddbimporter: {
              activityRiders: ["eerRemoteViewing", "eerDistantMessag"],
              itemRiders: [uuid],
            },
          },
        },
      },
      {
        name: "Remote Viewing",
        statuses: ["Incapacitated"],
        activitiesMatch: ["Remote Viewing"],
        options: {
          durationSeconds: 60,
          transfer: true,
          disabled: true,
        },
      },
    ];
  }

  static handlerOptions = {
    filterDuplicates: false,
    deleteBeforeUpdate: false,
    // add-only: a character import must never let the DEV delete-all option empty the pack
    allowDeleteAll: false,
    matchFlags: ["is2014", "is2024"],
    useCompendiumFolders: true,
    indexFilter: {
      fields: [
        "name",
        "flags.ddbimporter",
        "system.type.subtype",
        "system.source.rules",
      ],
    },
  };

  async importToken() {
    const ddbCharacter = this.ddbParser.ddbCharacter;
    const updateFeatures = (ddbCharacter
      ? foundry.utils.getProperty(ddbCharacter, "updateCompendiumItems") as boolean | undefined
        ?? ddbCharacter.forceCompendiumUpdate
      : undefined)
      ?? utils.getSetting<boolean>("character-update-policy-update-add-features-to-compendiums");

    const featureHandler = await DDBItemImporter.buildHandler<I5eLootItem>("features", this.tokens, updateFeatures, EerieToken.handlerOptions, this.handler);
    await featureHandler.buildIndex(EerieToken.handlerOptions.indexFilter);

  }

  async buildCompendiumFolders() {
    this.compendiumFolders = new DDBCompendiumFolders("traits");
    await this.compendiumFolders.loadCompendium("traits");
    const race = this.ddbParser.ddbCharacter?.raw.race;
    if (race) await this.compendiumFolders.createSubTraitFolders(race);
  }

  async generateToken() {
    await this.buildCompendiumFolders();

    this.tokens.push(this.TOKEN_TEMPLATE);

    await this.compendiumFolders.addCompendiumFolderIds(this.tokens);
    await this.importToken();
  }

  linkUpItemUUIDs() {
    const updates = [];
    for (const token of this.tokens) {
      const uuid = this.handler.compendiumIndex?.find((e) => e._id === token._id)?.uuid
        ?? this.handler.compendiumIndex?.find((e) =>
          foundry.utils.getProperty(e, "name") === token.name
          && foundry.utils.getProperty(e, "flags.ddbimporter.is2014") === token.flags?.ddbimporter?.is2014,
        )?.uuid;
      if (!uuid) continue;
      updates.push({ name: (token.name.split(":").pop() ?? "").trim(), uuid });
    }
  }

  override async cleanup() {
    this.handler = new DDBItemImporter("trait", [], EerieToken.handlerOptions);
    if (game.user.isGM) await this.generateToken();
    this.linkUpItemUUIDs();
  }

  get TOKEN_TEMPLATE(): I5eLootItem {
    return {
      "_id": "ddbEerieToken001",
      "type": "loot",
      "name": "Magical Token",
      "system": {
        "description": {
          "value": this.data.system.description.value,
          "chat": "",
        },
        "price": {
          "value": 0,
          "denomination": "gp",
        },
        "identifier": "magical-token",
        "source": {
          "revision": 1,
          "rules": this.data.system.source.rules,
        },
        "identified": true,
        "unidentified": {
          "description": "",
        },
        "container": null,
        "quantity": 1,
        "weight": {
          "value": 0,
          "units": "lb",
        },
        "rarities": [],
        "properties": [
          "mgc",
        ],
        "type": {
          "value": "resource",
          "subtype": "",
        },
      },
      "img": "icons/commodities/treasure/trinket-totem-bone-green.webp",
      "effects": [],
      "flags": {
        "ddbimporter": {
          "is2014": this.is2014,
          "is2024": this.is2024,
          "trait": "Eerie Token",
          "species": "Hexblood",
        },
      },
      "ownership": {
        "default": 0,
      },
    };
  }

}
