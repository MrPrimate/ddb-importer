import DDBEnricherData from "../../data/DDBEnricherData";

export default class ArmorModel extends DDBEnricherData {

  // the options are modelled on this feature, so DDB's options are not built as documents
  override get noChoiceBuild(): boolean {
    return true;
  }

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.NONE;
  }

  /**
   * The special weapons attack with Intelligence in place of their usual ability, so the attack
   * ability is "none" and the better of the two goes in the bonus; leaving the ability at its
   * default would add the Strength or Dexterity modifier a second time. 2024 Improved Armorer
   * (Improved Arsenal) adds +1 to the attack as well as the damage.
   */
  _specialWeaponAttackBonus(ability: "str" | "dex"): string {
    const bonus = `max(@abilities.${ability}.mod, @abilities.int.mod)`;
    return this.is2014 ? bonus : `${bonus} + @scale.${this.subclassIdentifier("Armorer")}.improved-armorer`;
  }

  /**
   * The generated ids of the model enchant activities, pinned so each model's long rest forward can
   * point at it. 2014 has no Guardian Pull Creature, so Infiltrator sits one place earlier.
   */
  get _modelIds(): { guardian: string; infiltrator: string; dreadnaught: string } {
    return {
      guardian: "addGuardian0IIII",
      infiltrator: this.is2014 ? "addInfiltrator3I" : "addInfiltrator4I",
      dreadnaught: "addDreadnaught8I",
    };
  }

  get _guardianActivities(): IDDBAdditionalActivity[] {
    const defensiveFieldUses = this._getUsesWithSpent({
      type: "class",
      name: "Defensive Field",
      max: "@prof",
      period: "lr",
    });
    const results: IDDBAdditionalActivity[] = [
      {
        init: {
          name: "Guardian",
          type: DDBEnricherData.ACTIVITY_TYPES.ENCHANT,
        },
        build: {
          generateTarget: true,
          generateActivation: true,
          // the model is swapped when you finish a Short or Long Rest
          activationOverride: {
            type: "shortRest",
          },
          // the model lasts until it is swapped at a rest; without this the description parser's
          // 1-minute reading would be stamped onto the applied enchantment by dnd5e 6.0
          durationOverride: {
            value: "",
            units: "spec",
            special: "Until the model is changed",
          },
          targetOverride: {
            affects: {
              type: "object",
            },
          },
        },
        overrides: {
          id: this._modelIds.guardian,
          data: {
            midiProperties: {
              triggeredActivityId: "none",
              triggeredActivityTargets: "targets",
              triggeredActivityRollAs: "self",
              forceDialog: false,
              confirmTargets: "never",
            },
            restrictions: {
              type: "equipment",
              categories: ["heavy", "light", "medium"],
              allowMagical: true,
            },
          },
        },
      },
      {
        init: {
          name: "Guardian: Thunder Gauntlet",
          type: DDBEnricherData.ACTIVITY_TYPES.ATTACK,
        },
        build: {
          generateTarget: true,
          generateRange: true,
          generateAttack: true,
          generateDamage: true,
          generateActivation: true,
          generateDuration: true,
          durationOverride: {
            units: "inst",
          },
          activationOverride: {
            type: "action",
          },
        },
        overrides: {
          id: "ddbThunderGauntl",
          // 2024 prints this weapon as Thunder Pulse; the 2014 text lives only on the chosen
          // model's DDB action
          useActivitySnippet: this.is2014
            ? { name: "Guardian Armor: Thunder Gauntlets", type: "class" }
            : { section: "Thunder Pulse" },
          targetType: "creature",
          data: {
            attack: {
              ability: "none",
              bonus: this._specialWeaponAttackBonus("str"),
            },
            img: "icons/magic/lightning/bolt-forked-large-blue.webp",
            range: {
              value: 5,
              long: null,
              units: "ft",
            },
            damage: {
              parts: [
                DDBEnricherData.basicDamagePart({
                  customFormula: this.is2014 ? null : `@scale.${this.subclassIdentifier("Armorer")}.thunder-pulse + max(@abilities.str.mod, @abilities.int.mod) + @scale.${this.subclassIdentifier("Armorer")}.improved-armorer`,
                  number: this.is2014 ? 1 : null,
                  denomination: this.is2014 ? 8 : null,
                  bonus: this.is2014 ? "max(@abilities.str.mod, @abilities.int.mod)" : null as unknown as string, // null clears the bonus; param type is narrower
                  type: "thunder",
                }),
              ],
            },
          },
        },
      },
      {
        init: {
          name: "Guardian: Defensive Field",
          type: DDBEnricherData.ACTIVITY_TYPES.HEAL,
        },
        build: {
          generateTarget: true,
          generateConsumption: true,
        },
        overrides: {
          id: "ddbDefensivField",
          useActivitySnippet: this.is2014
            ? { name: "Guardian Armor: Defensive Field", type: "class" }
            : { section: "Defensive Field" },
          targetType: "self",
          addActivityConsume: true,
          data: {
            img: "icons/magic/control/debuff-chains-ropes-net-white.webp",
            healing: DDBEnricherData.basicDamagePart({
              bonus: `@classes.${this.classIdentifier("Artificer")}.levels`,
              types: ["temphp"],
            }),
            uses: defensiveFieldUses,
          },
        },
      },
    ];

    if (this.is2024) {
      results.push({
        init: {
          name: "Guardian: Pull Creature",
          type: DDBEnricherData.ACTIVITY_TYPES.SAVE,
        },
        build: {
          generateTarget: true,
          generateRange: true,
          generateActivation: true,
          activationOverride: {
            type: "reaction",
          },
        },
        overrides: {
          activationCondition: "A creature ends it's turn within 30 feet of you",
          id: "ddbPullCreature1",
          useActivitySnippet: { feature: "Perfected Armor", section: "Guardian" },
          targetType: "creature",
          addActivityConsume: true,
          data: {
            save: {
              ability: ["str"],
              dc: {
                calculation: "int",
                formula: "",
              },
            },
            range: {
              value: "30",
              units: "ft",
            },
            visibility: {
              "level": {
                "min": 15,
                "max": null,
              },
              "requireAttunement": false,
              "requireIdentification": false,
              "requireMagic": false,
              "identifier": this.classIdentifier("Artificer"),
            },
            uses: {
              spent: 0,
              max: "max(1, @abilities.int.mod)",
              recovery: [{ period: "lr", type: "recoverAll", formula: undefined }],
            },
          },
        },
      });
    }

    return results;
  }

  get _infiltratorActivities(): IDDBAdditionalActivity[] {
    const results: IDDBAdditionalActivity[] = [
      {
        init: {
          name: "Infiltrator",
          type: DDBEnricherData.ACTIVITY_TYPES.ENCHANT,
        },
        build: {
          generateTarget: true,
          generateActivation: true,
          // the model is swapped when you finish a Short or Long Rest
          activationOverride: {
            type: "shortRest",
          },
          // the model lasts until it is swapped at a rest; without this the description parser's
          // 1-minute reading would be stamped onto the applied enchantment by dnd5e 6.0
          durationOverride: {
            value: "",
            units: "spec",
            special: "Until the model is changed",
          },
          targetOverride: {
            affects: {
              type: "object",
            },
          },
        },
        overrides: {
          id: this._modelIds.infiltrator,
          data: {
            midiProperties: {
              triggeredActivityId: "none",
              triggeredActivityTargets: "targets",
              triggeredActivityRollAs: "self",
              forceDialog: false,
              confirmTargets: "never",
            },
            restrictions: {
              type: "equipment",
              categories: ["heavy", "light", "medium"],
              allowMagical: true,
            },
          },
        },
      },
      {
        init: {
          name: "Infiltrator: Lightning Launcher",
          type: DDBEnricherData.ACTIVITY_TYPES.ATTACK,
        },
        build: {
          generateTarget: true,
          generateRange: true,
          generateAttack: true,
          generateDamage: true,
          generateActivation: true,
          generateDuration: true,
          durationOverride: {
            units: "inst",
          },
          activationOverride: {
            type: "action",
          },
        },
        overrides: {
          id: "ddbInfiltratLigh",
          useActivitySnippet: this.is2014
            ? { name: "Infiltrator Armor: Lightning Launcher", type: "class" }
            : { section: "Lightning Launcher" },
          targetType: "creature",
          data: {
            attack: {
              ability: "none",
              bonus: this._specialWeaponAttackBonus("dex"),
              type: {
                value: "ranged",
              },
            },
            img: "icons/magic/lightning/projectile-orb-blue.webp",
            range: {
              value: 90,
              long: 600,
              units: "ft",
            },
            damage: {
              parts: [
                DDBEnricherData.basicDamagePart({
                  customFormula: this.is2014 ? null : `@scale.${this.subclassIdentifier("Armorer")}.lightning-launcher + max(@abilities.dex.mod, @abilities.int.mod) + @scale.${this.subclassIdentifier("Armorer")}.improved-armorer`,
                  number: this.is2014 ? 1 : null,
                  denomination: this.is2014 ? 6 : null,
                  bonus: this.is2014 ? "max(@abilities.dex.mod, @abilities.int.mod)" : null as unknown as string, // null clears the bonus; param type is narrower
                  type: "lightning",
                }),
              ],
            },
          },
        },
      },
      {
        init: {
          name: "Infiltrator: Lightning Launcher (Extra Damage)",
          type: DDBEnricherData.ACTIVITY_TYPES.ATTACK,
        },
        build: {
          generateTarget: true,
          generateRange: true,
          generateAttack: true,
          generateDamage: true,
          generateActivation: true,
          generateDuration: true,
          durationOverride: {
            units: "inst",
          },
          activationOverride: {
            type: "special",
          },
        },
        overrides: {
          id: "ddbLightingExtra",
          useActivitySnippet: this.is2014
            ? { name: "Infiltrator Armor: Lightning Launcher", type: "class" }
            : { section: "Lightning Launcher" },
          targetType: "creature",
          activationCondition: "Once per turn",
          data: {
            img: "icons/magic/lightning/projectile-orb-blue.webp",
            range: {
              value: 90,
              long: 600,
              units: "ft",
            },
            damage: {
              parts: [
                DDBEnricherData.basicDamagePart({
                  customFormula: this.is2014 ? null : `@scale.${this.subclassIdentifier("Armorer")}.lightning-launcher`,
                  number: this.is2014 ? 1 : null,
                  denomination: this.is2014 ? 6 : null,
                  type: "lightning",
                }),
              ],
            },
          },
        },
      },
    ];

    if (this.is2024) {
      results.push({
        init: {
          name: "Infiltrator: Fly",
          type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
        },
        build: {
          generateTarget: true,
          generateRange: false,
          generateActivation: true,
          activationOverride: {
            type: "bonus",
          },
        },
        overrides: {
          id: "ddbInfiltratoFly",
          useActivitySnippet: { feature: "Perfected Armor", section: "Infiltrator" },
          addActivityConsume: true,
          targetType: "self",
          data: {
            visibility: {
              "level": {
                "min": 15,
                "max": null,
              },
              "requireAttunement": false,
              "requireIdentification": false,
              "requireMagic": false,
              "identifier": this.classIdentifier("Artificer"),
            },
            uses: {
              spent: 0,
              max: "max(1, @abilities.int.mod)",
              recovery: [{ period: "lr", type: "recoverAll", formula: undefined }],
            },
          },
        },
      });
    }

    return results;
  }

  get _dreadnaughtActivities(): IDDBAdditionalActivity[] {
    const results: IDDBAdditionalActivity[] = [
      {
        init: {
          name: "Dreadnaught",
          type: DDBEnricherData.ACTIVITY_TYPES.ENCHANT,
        },
        build: {
          generateTarget: true,
          generateActivation: true,
          // the model is swapped when you finish a Short or Long Rest
          activationOverride: {
            type: "shortRest",
          },
          // the model lasts until it is swapped at a rest; without this the description parser's
          // 1-minute reading would be stamped onto the applied enchantment by dnd5e 6.0
          durationOverride: {
            value: "",
            units: "spec",
            special: "Until the model is changed",
          },
          targetOverride: {
            affects: {
              type: "object",
            },
          },
        },
        overrides: {
          id: this._modelIds.dreadnaught,
          data: {
            midiProperties: {
              triggeredActivityId: "none",
              triggeredActivityTargets: "targets",
              triggeredActivityRollAs: "self",
              forceDialog: false,
              confirmTargets: "never",
            },
            restrictions: {
              type: "equipment",
              categories: ["heavy", "light", "medium"],
              allowMagical: true,
            },
          },
        },
      },
      // TODO: We should create a Force Demolisher item in the compendium and link instead of building this activity
      {
        init: {
          name: "Dreadnaught: Force Demolisher",
          type: DDBEnricherData.ACTIVITY_TYPES.ATTACK,
        },
        build: {
          generateTarget: true,
          generateRange: true,
          generateAttack: true,
          generateDamage: true,
          generateActivation: true,
          generateDuration: true,
          durationOverride: {
            units: "inst",
          },
          activationOverride: {
            type: "special",
          },
        },
        overrides: {
          id: "ddbForceDemolish",
          targetType: "creature",
          data: {
            range: {
              value: 10,
              units: "ft",
            },
            attack: {
              ability: "none",
              bonus: this._specialWeaponAttackBonus("str"),
              type: {
                value: "melee",
              },
            },
            img: "icons/weapons/hammers/hammer-double-glowing-yellow.webp",
            damage: {
              parts: [
                DDBEnricherData.basicDamagePart({
                  customFormula: `@scale.${this.subclassIdentifier("Armorer")}.force-demolisher + max(@abilities.str.mod, @abilities.int.mod) + @scale.${this.subclassIdentifier("Armorer")}.improved-armorer`,
                  type: "force",
                }),
              ],
            },
          },
        },
      },
      {
        init: {
          name: "Dreadnaught: Giant Stature (Large)",
          type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
        },
        build: {
          generateTarget: true,
          generateActivation: true,
          activationOverride: {
            type: "bonus",
          },
          targetOverride: {
            affects: {
              type: "object",
            },
          },
        },
        overrides: {
          id: "ddbGiantStatue00",
          targetType: "self",
          data: {
            midiProperties: {
              triggeredActivityId: "none",
              triggeredActivityTargets: "targets",
              triggeredActivityRollAs: "self",
              forceDialog: false,
              confirmTargets: "never",
            },
            duration: {
              units: "minute",
              value: "1",
            },
            effects: [
              {
                "_id": "ddbGiantStatue03",
                riders: {
                  activity: [],
                  effect: [],
                },
              },
            ],
          },
        },
      },
      {
        init: {
          name: "Dreadnaught: Giant Stature (Huge)",
          type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
        },
        build: {
          generateTarget: true,
          generateActivation: true,
          activationOverride: {
            type: "bonus",
          },
          targetOverride: {
            affects: {
              type: "object",
            },
          },
        },
        overrides: {
          id: "ddbGiantStatue01",
          targetType: "self",
          data: {
            midiProperties: {
              triggeredActivityId: "none",
              triggeredActivityTargets: "targets",
              triggeredActivityRollAs: "self",
              forceDialog: false,
              confirmTargets: "never",
            },
            duration: {
              units: "minute",
              value: "1",
            },
            visibility: {
              "level": {
                "min": 15,
                "max": null,
              },
              "requireAttunement": false,
              "requireIdentification": false,
              "requireMagic": false,
              "identifier": this.classIdentifier("Artificer"),
            },
            effects: [
              {
                "_id": "ddbGiantStatue04",
                "level": {
                  "min": 15,
                  "max": null,
                },
                riders: {
                  activity: [],
                  effect: [],
                },
              },
            ],
          },
        },
      },
    ];

    return results;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {

    const results = [
      ...this._guardianActivities,
      ...this._infiltratorActivities,
    ];

    if (this.is2024) {
      results.push(...this._dreadnaughtActivities);
    }

    // last, so the index-based ids of the activities above stay as they were
    const models: [string, string][] = [
      ["Guardian", this._modelIds.guardian],
      ["Infiltrator", this._modelIds.infiltrator],
      ...(this.is2024 ? [["Dreadnaught", this._modelIds.dreadnaught] as [string, string]] : []),
    ];
    results.push(...models.map(([name, targetId]) => DDBEnricherData.longRestForward({
      targetId,
      name,
      condition: "Finish a Long Rest: change the armor's model",
    })));

    return results;
  }

  get _guardianEffects(): IDDBEffectHint[] {
    return [
      {
        name: "Guardian",
        activityMatch: "Guardian",
        type: "enchant",
        changes: [
          DDBEnricherData.ChangeHelper.overrideChange(`{} [Guardian]`, 20, "name"),
          DDBEnricherData.ChangeHelper.overrideChange("", 20, "system.strength"),
          DDBEnricherData.ChangeHelper.addChange("foc", 20, "system.properties"),
        ],
        data: {
          flags: {
            ddbimporter: {
              activityRiders: this.is2014
                ? ["ddbThunderGauntl", "ddbDefensivField"]
                : ["ddbThunderGauntl", "ddbDefensivField", "ddbPullCreature1"],
            },
          },
          duration: {
            value: null,
            expiry: null,
            expired: null,
          },
        },
      },
      {
        name: "Thunder Struck",
        activityMatch: "Guardian: Thunder Gauntlet",
        options: {
          expiry: "sourceStart",
          description: `Disadvantage on attack rolls against targets other than you until the start of your next turn`,
        },
        midiChanges: [
          DDBEnricherData.ChangeHelper.unsignedAddChange("!workflow.target.getName('@token.name')", 20, "flags.midi-qol.disadvantage.attack.all"),
        ],
        data: {
          img: "icons/skills/melee/unarmed-punch-fist-white.webp",
        },
      },
    ];
  }

  get _infiltratorEffects(): IDDBEffectHint[] {
    return [
      {
        name: "Infiltrator Armor",
        activityMatch: "None",
        options: {
          // disabled: true,
          transfer: true,
        },
        changes: [
          DDBEnricherData.ChangeHelper.addChange("5", 20, "system.attributes.movement.speeds.walk"),
          DDBEnricherData.ChangeHelper.advantageSkillChange("ste"),
        ],
        midiOptionalChanges: [
          {
            name: "lightningLauncher",
            data: {
              label: "Use Lightning Launcher extra damage?",
              count: "turn",
              "damage.all": this.is2014 ? "1d6[lightning]" : `@scale.${this.subclassIdentifier("Armorer")}.lightning-launcher[lightning]`,
              activation: `"@workflow.activity.name" == "Infiltrator: Lightning Launcher"`,
            },
          },
        ],
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eChange(
            `bonus=${this.is2014 ? "1d6[lightning]" : `@scale.${this.subclassIdentifier("Armorer")}.lightning-launcher[lightning]`}; oncePerTurn; optin; activity.name.includes('Lightning Launcher')`,
            20,
            "flags.automated-conditions-5e.damage.bonus",
          ),
        ],
        data: {
          _id: "ddbInfiltratorEf",
          duration: {
            value: null,
            expiry: null,
            expired: null,
          },
        },
      },
      {
        name: "Infiltrator",
        activityMatch: "Infiltrator",
        type: "enchant",
        changes: [
          DDBEnricherData.ChangeHelper.overrideChange(`{} [Infiltrator]`, 30, "name"),
          DDBEnricherData.ChangeHelper.overrideChange("", 20, "system.strength"),
          DDBEnricherData.ChangeHelper.addChange("foc", 20, "system.properties"),
        ],
        data: {
          duration: {
            value: null,
            expiry: null,
            expired: null,
          },
          flags: {
            ddbimporter: {
              activityRiders: this.is2014
                ? ["ddbInfiltratLigh", "ddbLightingExtra"]
                : ["ddbInfiltratLigh", "ddbLightingExtra", "ddbInfiltratoFly"],
              effectRiders: ["ddbInfiltratorEf"],
            },
          },
        },
      },
      {
        name: "Infiltrator: Flight",
        activityMatch: "Infiltrator: Fly",
        options: {
          // "until the end of your turn"; the feature text also parses a one-minute clause,
          // which must not become a counted ceiling beside the turn edge
          expiry: "turnEnd",
          durationSeconds: null,
          description: `You gain flight equal to twice your speed until the end of your turn`,
        },
        changes: [
          DDBEnricherData.ChangeHelper.upgradeChange("(2 * @attributes.movement.speeds.walk)", 20, "system.attributes.movement.speeds.fly"),
        ],
      },
    ];
  }

  get _dreadnaughtEffects(): IDDBEffectHint[] {
    return [
      {
        name: "Dreadnaught",
        activityMatch: "Dreadnaught",
        type: "enchant",
        changes: [
          DDBEnricherData.ChangeHelper.overrideChange(`{} [Dreadnaught]`, 20, "name"),
          DDBEnricherData.ChangeHelper.overrideChange("", 20, "system.strength"),
          DDBEnricherData.ChangeHelper.addChange("foc", 20, "system.properties"),
        ],
        data: {
          flags: {
            ddbimporter: {
              activityRiders: ["ddbForceDemolish", "ddbGiantStatue00", "ddbGiantStatue01"],
              // effectRiders: ["ddbGiantStatue03", "ddbGiantStatue04"],
            },
          },
          duration: {
            value: null,
            expiry: null,
            expired: null,
          },
        },
      },
      {
        name: "Giant Stature (Large)",
        activityMatch: "Giant Stature (Large)",
        changes: [
          DDBEnricherData.ChangeHelper.overrideChange("lg", 20, "system.traits.size"),
          // DDBEnricherData.ChangeHelper.addChange("", 20, "system.range"),
        ],
        data: {
          _id: "ddbGiantStatue03",
          duration: {
            value: 60,
            units: "seconds",
          },
        },
      },
      {
        name: "Giant Stature (Huge)",
        activityMatch: "Giant Stature (Huge)",
        changes: [
          DDBEnricherData.ChangeHelper.overrideChange("huge", 20, "system.traits.size"),
          // DDBEnricherData.ChangeHelper.addChange("", 20, "system.range"),
        ],
        data: {
          _id: "ddbGiantStatue04",
          duration: {
            value: 60,
            units: "seconds",
          },
        },
      },
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const results: IDDBEffectHint[] = [
      ...this._guardianEffects,
      ...this._infiltratorEffects,
    ];

    if (this.is2024) {
      results.push(...this._dreadnaughtEffects);
    }

    return results;

  }

  override get override(): IDDBOverrideData {
    return {
      descriptionSuffix: this.is2014
        ? `
<section class="secret ddbSecret" id="secret-ddbArmorModel">
<p><strong>Implementation Details</strong></p>
<p>Use the Enchantments to select your armor model.</p>
</section>`
        : `
<section class="secret ddbSecret" id="secret-ddbArmorModel">
<p><strong>Implementation Details</strong></p>
<p>Use the Enchantments to select your armor model. The bonuses from Improved Armorer and Perfected Armor will be applied as you level.</p>
</section>`,
    };
  }
}
