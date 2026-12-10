import { DICTIONARY } from "../../config/_module";
import DDBMonster from "../DDBMonster";
import { utils, logger, CompendiumHelper } from "../../lib/_module";
import { DDBDescriptions } from "../lib/_module";

DDBMonster.prototype.parseOutInnateSpells = function(this: DDBMonster, text: string) {
  // handle innate style spells here
  // 3/day each: charm person (as 5th-level spell), color spray, detect thoughts, hold person (as 3rd-level spell)
  // console.log(text);
  const innateSearch = /^(\d+)\/(\w+)(?:\s+each)?:\s+(.*$)/i;
  const innateMatch = text.match(innateSearch);
  // console.log(innateMatch);
  if (innateMatch) {
    const spellArray = innateMatch[3].split(",").map((spell: any) => spell.trim());
    spellArray.forEach((spell: any) => {
      this.spellList.innate.push({ name: spell, type: innateMatch[2], value: innateMatch[1], innate: this.spellList.innateMatch });
    });
  }

  // At will: dancing lights
  const atWillSearch = /^At (?:will):\s+(.*$)/i;
  const atWillMatch = text.match(atWillSearch);
  if (atWillMatch) {
    const spellArray = atWillMatch[1].split(",").map((spell: any) => spell.trim());
    spellArray.forEach((spell: any) => {
      if (this.spellList.innateMatch) {
        this.spellList.innate.push({ name: spell, type: "atwill", value: null, innate: this.spellList.innateMatch });
      } else {
        this.spellList.atwill.push(spell);
      }

    });
  }

  // last ditch attempt, mephits have some weird formating
  if (!innateMatch && !atWillMatch) {
    const mephitMatch = text.match(/(\d+)\/(\w+)(?:.*)?cast (.*),/i);
    if (mephitMatch) {
      // "can cast the arcane eye spell," names the spell inside "the ... spell", keeping a
      // qualifier straight after it ("(spell save DC 13)") but not a purpose ("to contact ...")
      const spell = mephitMatch[3].trim().replace(/^the (.+?) spell\b( \([^)]*\))?.*$/i, "$1$2");
      // a count per day is an innate use whether or not an Innate Spellcasting heading came first
      this.spellList.innate.push({ name: spell, type: mephitMatch[2], value: mephitMatch[1], innate: true });
    }
  }
};


// e.g. The archmage can cast disguise self and invisibility at will and has the following wizard spells prepared:
DDBMonster.prototype.parseAdditionalAtWillSpells = function(this: DDBMonster, text: string) {
  const atWillSearch = /can cast (.*?) at will/i;
  const atWillMatch = text.match(atWillSearch);
  let atWillSpells = [];
  if (atWillMatch) {
    atWillSpells = atWillMatch[1].replace(" and", ",").split(",").map((spell: any) => spell.split("(", 1)[0].trim());
  }

  this.spellList.atwill.push(...atWillSpells);
};


/**
 * Parses out spells from the monster description block
 * @param {string} text The spell text to parse
 * @param {object} [options] Options to pass to the function
 * @param {string} [options.pactText] The pact text to parse
 * @returns {void}
 */

DDBMonster.prototype.parseOutSpells = function(this: DDBMonster, text: string, { pactText = null }: { pactText?: string | null } = {}) {
  // console.log(text);
  const spellLevelSearch = /^(Cantrip|\d)(?:st|th|nd|rd)?(?:\s*(?:Level|level))?(?:s)?\s+\((at will|at-will|\d)\s*(?:slot|slots)?\):\s+(.*$)/;
  const match = text.match(spellLevelSearch);

  const warlockLevelSearch = /^1st–(\d)(?:st|th|nd|rd)\s+level\s+\((\d)\s+(\d)(?:st|th|nd|rd)?\s*(?:Level|level|-level)\s*(?:slot|slots)?\):\s+(.*$)/;
  const warlockMatch = text.match(warlockLevelSearch);

  const otherWarlockSearch = /^(\d)\s*(?:st|th|nd|rd)?\s*(?:Level|level|-level):\s+(.*$)/i;
  const otherWarlockMatch = text.match(otherWarlockSearch);

  const pactSearchRegex = /has\s(\w*)\s(\d)(?:st|th|nd|rd)\s*(?:level|-level)\s+spell\s+slot/i;
  const pactTextSlotsMatch = (otherWarlockMatch && pactText) ? pactText.match(pactSearchRegex) : null;

  // console.warn("info", {
  //   match,
  //   warlockMatch,
  //   otherWarlockMatch,
  //   pactTextSlotsMatch,
  //   expression: !match && (!warlockMatch || !pactTextSlotsMatch),
  //   expression2: !match && !warlockMatch && !pactTextSlotsMatch,
  //   warlock: !(warlockMatch || pactTextSlotsMatch),
  //   expression3: !match && !(warlockMatch || pactTextSlotsMatch),
  // });

  if (!match && !(warlockMatch || pactTextSlotsMatch)) {
    this.parseOutInnateSpells(text);
    return;
  }

  const spells = this.npc.system.spells;
  if (!spells) {
    logger.warn(`parseOutSpells: missing npc spell slot data for ${this.source.name}`);
    return;
  }

  const spellLevel = (match) ? match[1] : "pact";
  const slots = (match)
    ? match[2]
    : (warlockMatch)
      ? warlockMatch[2]
      : (pactTextSlotsMatch)
        ? DICTIONARY.numbers.find((n) => n.natural === pactTextSlotsMatch[1])?.num
        : undefined;
  const spellMatches = (match)
    ? match[3]
    : (warlockMatch)
      ? warlockMatch[4]
      : otherWarlockMatch?.[2];

  if (spellMatches === undefined) {
    logger.warn(`parseOutSpells: unable to determine spell list for ${this.source.name}`, { text });
    return;
  }

  // console.warn("Processing spells", {
  //   spellLevel,
  //   slots,
  //   spellMatches,
  // });
  const intSlots = parseInt(String(slots));
  if (Number.isInteger(parseInt(spellLevel)) && Number.isInteger(intSlots)) {
    logger.debug("Spell level parsing");
    const slotKey = `spell${spellLevel}` as keyof I5eSpellSlots;
    const slot = spells[slotKey];
    if (slot) {
      slot["value"] = intSlots;
      slot["max"] = String(slots);
      slot["override"] = intSlots;
    } else {
      logger.warn(`parseOutSpells: no ${String(slotKey)} slot data found for ${this.source.name}`);
    }
    const spellArray = spellMatches.split(",").map((spell) => spell.trim());
    this.spellList.class.push(...spellArray);
  } else if (spellLevel === "pact" && Number.isInteger(intSlots)) {
    logger.debug("Spell pact parsing");
    const pactSlot = spells.pact;
    if (pactSlot) {
      pactSlot["value"] = intSlots;
      pactSlot["max"] = String(slots);
      pactSlot["override"] = intSlots;
      foundry.utils.setProperty(pactSlot, "level", warlockMatch ? warlockMatch[3] : pactTextSlotsMatch?.[2]);
    } else {
      logger.warn(`parseOutSpells: no pact slot data found for ${this.source.name}`);
    }
    const spellArray = spellMatches.split(",").map((spell) => spell.trim());
    this.spellList.pact.push(...spellArray);
  } else if (["at will", "at-will"].includes(String(slots))) {
    logger.debug("Spell at-will parsing");
    // at will spells
    const spellArray = spellMatches.replace(/\*/g, "").split(",").map((spell) => spell.trim());
    this.spellList.atwill.push(...spellArray);
  }

};

interface ISpellEdgeCase {
  name: string;
  edge: string | null;
}

function splitEdgeCase(spell: string): ISpellEdgeCase {
  const result: ISpellEdgeCase = {
    name: spell,
    edge: null,
  };

  const splitSpell = spell.split("(");
  if (splitSpell.length > 1) {
    result.name = splitSpell[0].trim();
    result.edge = splitSpell[1].split(")")[0].trim();
  }

  return result;
}

DDBMonster.prototype._generateSpellEdgeCases = function(this: DDBMonster) {
  ["pact", "class", "atwill"].forEach((spellType) => {
    for (const spellName of (this.spellList as Record<string, any>)[spellType]) {
      const edgeCheck = splitEdgeCase(`${spellName}`);
      if (edgeCheck.edge) {
        const edgeEntry = {
          name: edgeCheck.name,
          type: spellType,
          edge: edgeCheck.edge,
        };
        this.spellList.edgeCases.push(edgeEntry);
      }
      // spellName = edgeCheck.name;
    }
  });

  // innate
  this.spellList.innate.forEach((spellMap) => {
    const edgeCheck = splitEdgeCase(spellMap.name);
    spellMap.name = edgeCheck.name;
    if (edgeCheck.edge) {
      const edgeEntry = {
        name: edgeCheck.name,
        type: "innate",
        edge: edgeCheck.edge,
      };
      this.spellList.edgeCases.push(edgeEntry);
    }
  });
};


// this.spellcasting = {
//   spelldc: 10,
//   spellcasting: "", // ability associated
//   spellLevel: 0,
//   spellAttackBonus: 0,
// };
// this.spellList = {
//   class: [],
//   pact: [],
//   atwill: [],
//   // {name: "", type: "srt/lng/day", value: 0} // check these values
//   innate: [],
//   edgeCases: [], // map { name: "", type: "", edge: "" }
//   ignoredComponents: [],
//   innateMatch: false,
//   concentration: true,
// };

// <p><em><strong>Innate Spellcasting.</strong></em> The oblex&rsquo;s innate spellcasting ability is Intelligence (spell save DC 15). It can innately cast the following spells, requiring no components:</p>\r\n<p>3/day each: charm person (as 5th-level spell), color spray, detect thoughts, hold person (as 3rd-level spell)</p>

DDBMonster.prototype._generateSpells = function(this: DDBMonster) {
  if (this.useCastActivity) return;

  // some monsters have poor spell formating, reported and might be able to remove in future
  // https://www.dndbeyond.com/forums/d-d-beyond-general/bugs-support/91228-sir-godfrey-gwilyms-spell-statblock
  const possibleSpellSources = this.source.specialTraitsDescription + this.source.actionsDescription;
  const specialTraits = possibleSpellSources.replace(/<br \/>/g, "</p><p>");

  const dom = utils.htmlToDocumentFragment(specialTraits);

  dom.childNodes.forEach((node) => {
    if (node.textContent == "\n") {
      dom.removeChild(node);
    }
  });

  const pactText = specialTraits.includes("knows the following warlock spells")
    ? specialTraits
    : undefined;

  dom.childNodes.forEach((node) => {
    const spellText = utils.nameString(node.textContent ?? "");
    const trimmedText = spellText.trim();

    const spellCastingRegEx = new RegExp(/^Spellcasting|^(?:(?!Innate).)(\w+)\sSpellcasting/);
    const innateSpellCastingRegEx = new RegExp(/^Innate Spellcasting/);
    const spellcastingMatch = spellCastingRegEx.test(trimmedText);
    const innateSpellcastingMatch = innateSpellCastingRegEx.test(trimmedText);

    // lets see if the spell block is innate
    if (innateSpellcastingMatch) {
      this.spellList.innateMatch = true;
    } else if (spellcastingMatch) {
      this.spellList.innateMatch = false;
    }

    for (const component of DDBDescriptions.monsterIgnoredComponents(trimmedText)) {
      if (!this.spellList.ignoredComponents.includes(component)) this.spellList.ignoredComponents.push(component);
    }

    const noConcentrationSearch = new RegExp(/no concentration|no material components or concentration|no spell components or concentration/);
    const noConcentrationMatch = noConcentrationSearch.test(trimmedText);

    if (noConcentrationMatch) {
      this.spellList.concentration = false;
    }

    this.parseOutSpells(spellText, { pactText });
    this.parseAdditionalAtWillSpells(spellText);
  });

  this._generateSpellEdgeCases();

  logger.debug("Parsed spell list", this.spellList);

  // this.spellcasting = {
  //   spelldc,
  //   spellcasting,
  //   spellLevel,
  //   spells,
  //   spellList,
  //   spellAttackBonus,
  // };

  const monsterMunch = this.npc.flags?.monsterMunch;
  if (monsterMunch) {
    monsterMunch["spellList"] = this.spellList;
  } else {
    logger.warn(`_generateSpells: missing monsterMunch flags for ${this.source.name}`);
  }

};


/**
 * Retrieves matching spells from a compendium given a list of names.
 * @param {string[]} spells List of spell names to search for.
 * @returns {<Item[]>} A list of spells objects that were found.
 */
DDBMonster.prototype.retrieveCompendiumSpells = async function(this: DDBMonster, spells: string[]): Promise<I5eSpellItem[]> {
  const compendiumName = await utils.getSetting<string>("entity-spell-compendium");
  const compendiumSpells = await CompendiumHelper.retrieveMatchingCompendiumItems(spells, compendiumName, {
    "system.source.rules": this.use2024Spells ? "2024" : "2014",
  });
  const itemData = compendiumSpells.map((i) => {
    delete i._id;
    delete i.uuid;
    return i;
  }) as I5eSpellItem[];

  return itemData;
};

DDBMonster.prototype.getSpellEdgeCase = function(this: DDBMonster, spell: I5eSpellItem, type: string) {
  const edgeCases = this.spellList.edgeCases;
  const edgeCase = edgeCases.find((edge: any) => edge.name.toLowerCase() === spell.name.toLowerCase() && edge.type === type);

  if (edgeCase) {
    logger.debug(`Spell edge case for ${spell.name}`);
    switch (edgeCase.edge.toLowerCase()) {
      case "self":
      case "self only":
        if (spell.system.target.affects) {
          spell.system.target.affects.type = "self";
          logger.debug("spell target changed to self");
        }
        break;
      // no default
    }
    spell.name = edgeCase.edge.includes("save DC") ? spell.name : `${spell.name} (${edgeCase.edge})`;
    spell.system.description.value = `<p><b>Special Notes: ${edgeCase.edgeDescription ?? edgeCase.edge}.</b></p>\n\n${spell.system.description.value}`;

    if (spell.system.description.chat !== "") {
      spell.system.description.chat = `<p><b>Special Notes: ${edgeCase.edgeDescription ?? edgeCase.edge}.</b></p>\n\n${spell.system.description.chat}`;
    }

    const diceSearch = /(\d+)d(\d+)/;
    const diceMatch = edgeCase.edge.match(diceSearch);
    if (diceMatch) {
      for (const key of Object.keys(spell.system.activities)) {
        const activity = spell.system.activities[key];
        if (!("damage" in activity)) continue;
        const damageParts = activity.damage?.parts;
        if (!damageParts || damageParts.length === 0) continue;
        damageParts[0].number = null;
        damageParts[0].denomination = null;
        damageParts[0].custom = {
          enabled: true,
          formula: diceMatch[0],
        };
        spell.system.activities[key] = activity;
      }
    }

    // save DC 12
    const saveSearch = /save DC (\d+)/;
    const saveMatch = edgeCase.edge.match(saveSearch);
    if (saveMatch) {
      for (const key of Object.keys(spell.system.activities)) {
        const activity = spell.system.activities[key];
        if (!("save" in activity)) continue;
        activity.save.dc = {
          formula: saveMatch[1],
          calculation: "",
        };
        spell.system.activities[key] = activity;
      }
    }
  }

  if (this.spellList.ignoredComponents.includes("material")) {
    spell.system.materials = {
      value: "",
      consumed: false,
      cost: 0,
      supply: 0,
    };
  }
  for (const component of this.spellList.ignoredComponents) {
    spell.system.properties = utils.removeFromProperties(spell.system.properties, component);
  }

  if (!this.spellList.concentration) {
    spell.system.properties = utils.removeFromProperties(spell.system.properties, "concentration");
  }

  if (this.spellList.overrideData) {
    const overrideData = this.spellList.overrideData;
    spell = foundry.utils.mergeObject(spell, overrideData) as unknown as I5eSpellItem;
  }

};

// temporary spell hints
// these cover current gaps in the parser, or blocks that are impossible to parse
DDBMonster.prototype._addSpellHints = function(this: DDBMonster) {
  switch (this.name) {
    case "Faerie Dragon (Younger)":
    case " Faerie Dragon (Younger)": {
      this.spellList.innate = [
        { name: "Dancing Lights", type: "day", edge: "Red", value: 1, edgeDescription: "Available to Red, Orange, Yellow" },
        { name: "Mage Hand", type: "day", edge: "Red", value: 1, edgeDescription: "Available to Red, Orange, Yellow" },
        { name: "Minor Illusion", type: "day", edge: "Red", value: 1, edgeDescription: "Available to Red, Orange, Yellow" },
        { name: "Color Spray", type: "day", edge: "Orange", value: 1, edgeDescription: "Available to Orange, Yellow" },
        { name: "Mirror Image", type: "day", edge: "Yellow", value: 1, edgeDescription: "Available to Yellow" },
      ];
      this.spellList.edgeCases = foundry.utils.deepClone(this.spellList.innate).map((s) => {
        s.type = "innate";
        return s;
      }) as  IMonsterSpellEdgeCase[];
      this.spellList.ignoredComponents.push("material");
      break;
    }
    case "Faerie Dragon (Older)":
    case " Faerie Dragon (Older)":
    case "Otto": {
      this.spellList.innate = [
        { name: "Dancing Lights", type: "day", edge: "Red", value: 1, edgeDescription: "Available to Red, Orange, Yellow, Green, Blue, Indigo and Violet" },
        { name: "Mage Hand", type: "day", edge: "Red", value: 1, edgeDescription: "Available to Red, Orange, Yellow, Green, Blue, Indigo and Violet" },
        { name: "Minor Illusion", type: "day", edge: "Red", value: 1, edgeDescription: "Available to Red, Orange, Yellow, Green, Blue, Indigo and Violet" },
        { name: "Color Spray", type: "day", edge: "Orange", value: 1, edgeDescription: "Available to Orange, Yellow, Green, Blue, Indigo and Violet" },
        { name: "Mirror Image", type: "day", edge: "Yellow", value: 1, edgeDescription: "Available to Yellow, Green, Blue, Indigo and Violet" },
        { name: "Suggestion", type: "day", edge: "Green", value: 1, edgeDescription: "Available to Green, Blue, Indigo and Violet" },
        { name: "Major Image", type: "day", edge: "Blue", value: 1, edgeDescription: "Available to Blue, Indigo and Violet" },
        { name: "Hallucinatory Terrain", type: "day", edge: "Indigo", value: 1, edgeDescription: "Available to Indigo and Violet" },
        { name: "Polymorph", type: "day", edge: "Violet", value: 1, edgeDescription: "Available to Indigo" },
      ];
      this.spellList.edgeCases = foundry.utils.deepClone(this.spellList.innate).map((s) => {
        s.type = "innate";
        return s;
      }) as IMonsterSpellEdgeCase[];
      this.spellList.ignoredComponents.push("material");
      break;
    }
    case "Fathomer": {
      //   this.spellList.pact = [
      //     { name: "armor of agathys", type: "" },
      //     { name: "expeditious retreat", type: "" },
      //     { name: "hex", type: "" },
      //     { name: "invisibility", type: "" },
      //     { name: "vampiric touch", type: "" },
      // ];
      this.spellList.atwill.push("Mage Armor");
      break;
    }
    case "Hypnos Magen": {
      this.spellList.atwill = ["Suggestion"];
      this.spellList.ignoredComponents.push("material");
      this.spellcasting.spellcasting = "int";
      break;
    }
    case "Puppeteer Parasite": {
      this.spellList.innate = [{ name: "Suggestion", type: "day", value: 1 }];
      this.spellList.ignoredComponents.push("material");
      break;
    }
    case "Sephek Kaltro": {
      this.spellList.innate = [{ name: "Misty Step", type: "day", value: 3 }];
      this.spellList.ignoredComponents.push("material");
      break;
    }
    case "Black Abishai": {
      this.spellList.atwill = ["Darkness"];
      this.spellList.ignoredComponents.push("material");
      this.spellList.concentration = false;
      this.spellcasting.spellcasting = "wis";
      this.spellList.overrideData = {
        system: {
          range: {
            value: "120",
          },
        },
      };
      break;
    }
    // case "Priest of Osybus (Deathly)": {
    //   this.spellList.innate = [{ name: "Circle of Death", type: "charge", value: 1, recharge: "5" }];
    //   break;
    // }
    // no default
  }
};

DDBMonster.prototype.addSpells = async function(this: DDBMonster) {
  if (this.useCastActivity) return;
  this._addSpellHints();
  // check to see if we have munched flags to work on
  if (!this.spellList) return;

  logger.debug(`Adding Spell List`, this.spellList);
  const atWill = this.spellList.atwill;
  const klass = this.spellList.class;
  const innate = this.spellList.innate;
  const pact = this.spellList.pact;

  if (atWill.length !== 0) {
    logger.debug("Retrieving at Will spells:", atWill);
    let spells = await this.retrieveCompendiumSpells(atWill);
    spells = spells.filter((spell) => spell !== null).map((spell) => {
      if (spell.system.level == 0) {
        spell.system.method = "spell";
        spell.system.prepared = CONFIG.DND5E.spellPreparationStates.always.value;
      } else {
        spell.system.method = "atwill";
        spell.system.prepared = CONFIG.DND5E.spellPreparationStates.always.value;
        spell.system.uses = {
          spent: null,
          max: null,
          recovery: [],
        };
      }
      this.getSpellEdgeCase(spell, "atwill");
      return spell;
    });
    this.items.push(...spells);
  }

  // class spells
  if (klass.length !== 0) {
    logger.debug("Retrieving class spells:", klass);
    let spells = await this.retrieveCompendiumSpells(klass);
    spells = spells.filter((spell) => spell !== null).map((spell) => {
      spell.system.method = "spell";
      spell.system.prepared = CONFIG.DND5E.spellPreparationStates.prepared.value;
      this.getSpellEdgeCase(spell, "class");
      return spell;
    });
    this.items.push(...spells);
  }

  // pact spells
  if (pact.length !== 0) {
    logger.debug("Retrieving pact spells:", pact);
    let spells = await this.retrieveCompendiumSpells(pact);
    spells = spells.filter((spell) => spell !== null).map((spell) => {
      spell.system.method = "pact";
      spell.system.prepared = CONFIG.DND5E.spellPreparationStates.always.value;
      this.getSpellEdgeCase(spell, "pact");
      return spell;
    });
    this.items.push(...spells);
  }

  // innate spells
  if (innate.length !== 0) {
    // innate:
    // {name: "", type: "srt/lng/day", value: 0}
    logger.debug("Retrieving innate spells:", innate);
    const innateSpellNames = innate.map((s) => s.name);
    const spells = await this.retrieveCompendiumSpells(innateSpellNames);
    const innateSpells = spells.filter((spell) => spell !== null)
      .map((spell) => {
        const spellInfo = innate.find((w) => w.name.toLowerCase() == spell.name.toLowerCase());
        if (spellInfo) {
          const isAtWill = foundry.utils.hasProperty(spellInfo, "innate") && !spellInfo.innate;
          if (spell.system.level == 0) {
            spell.system.method = "spell";
            spell.system.prepared = CONFIG.DND5E.spellPreparationStates.always.value;
          } else {
            spell.system.method = isAtWill ? "atwill" : "innate";
            spell.system.prepared = CONFIG.DND5E.spellPreparationStates.always.value;
          }
          if (isAtWill && spellInfo.type === "atwill") {
            spell.system.uses = {
              spent: null,
              max: null,
              recovery: [],
            };
          } else if (spellInfo.value) {
            const perLookup = DICTIONARY.resets.find((d) => d.id == spellInfo.type);
            const period = spellInfo.type === "atwill"
              ? null
              : (perLookup && !perLookup.isCharges)
                ? perLookup.value
                : "day";
            spell.system.uses = {
              spent: 0,
              max: `${spellInfo.value}`,
              recovery: [
                { period, type: "recoverAll", formula: undefined },
              ],
            };
            for (const key of Object.keys(spell.system.activities)) {
              const activity = spell.system.activities[key];
              if (!activity.consumption?.spellSlot) continue;
              activity.consumption.spellSlot = false;
              if (!activity.consumption.targets) {
                activity.consumption.targets = [];
              }
              activity.consumption.targets.push({
                type: "itemUses",
                target: "",
                value: 1,
                scaling: {
                  mode: "",
                  formula: "",
                },
              });
              spell.system.activities[key] = activity;
            }
          }
          this.getSpellEdgeCase(spell, "innate");
        }
        return spell;
      });
    this.items.push(...innateSpells);
  }
};
