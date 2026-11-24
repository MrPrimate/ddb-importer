import { logger } from "../../lib/_module";
import DDBCompanionMixin from "./DDBCompanionMixin";

export default class DDBCompanion2014 extends DDBCompanionMixin {
  blockDatas: NodeListOf<HTMLElement>;

  constructor(block: HTMLElement, options: IDDBCompanionMixinOptions = {}) {
    super(DDBCompanion2014.classicStatBlock(block), options);
    this.blockDatas = this.block.querySelectorAll("p.Stat-Block-Styles_Stat-Block-Data");
  }

  static MODERN_STAT_BLOCK_SELECTOR = "div.monster--stat-block";

  /**
   * Newer 2014 printings (The Book of Many Things' Spirit of Death) use DDB's `monster--` stat block
   * markup: a heading for the title, unclassed data lines and a `monster--stats` grid of alternating
   * ability names and scores. This parser reads the older `Stat-Block-Styles_` markup, so such a
   * block is converted on a copy, leaving the description's own markup alone. Any other block is
   * returned as is.
   */
  static classicStatBlock(block: HTMLElement): HTMLElement {
    if (!block.matches(DDBCompanion2014.MODERN_STAT_BLOCK_SELECTOR)) return block;
    const doc = block.ownerDocument;
    const copy = block.cloneNode(true) as HTMLElement;
    const children = Array.from(copy.children) as HTMLElement[];

    const heading = children.find((el) => (/^H[1-6]$/).test(el.tagName));
    if (heading) {
      const title = doc.createElement("p");
      title.className = "Stat-Block-Styles_Stat-Block-Title";
      title.innerHTML = heading.innerHTML;
      heading.replaceWith(title);
    }

    // The data lines run from the title to the Challenge line, which DDB classes `monster--data-last`.
    // The features follow it and are read from there, so without that class the Challenge line
    // stands in.
    const dataLast = children.find((el) => el.classList.contains("monster--data-last"))
      ?? children.find((el) => el.tagName === "P" && (el.textContent ?? "").trim().startsWith("Challenge"));
    let metadataDone = false;
    for (const el of children) {
      if (el === heading || el.tagName !== "P") continue;
      if (el === dataLast) {
        el.classList.add("Stat-Block-Styles_Stat-Block-Data-Last");
        break;
      }
      const startsWithStrong = el.firstElementChild?.tagName === "STRONG"
        && (el.textContent ?? "").trim().startsWith((el.firstElementChild.textContent ?? "").trim());
      if (startsWithStrong) {
        el.classList.add("Stat-Block-Styles_Stat-Block-Data");
      } else if (!metadataDone) {
        el.classList.add("Stat-Block-Styles_Stat-Block-Metadata");
      }
      metadataDone = true;
    }

    const stats = copy.querySelector(":scope > div.monster--stats");
    if (stats) {
      const scores = doc.createElement("div");
      scores.className = "stat-block-ability-scores";
      // DDB prints the grid flat, a name cell then its "16 (+3)" score cell, so cells pair in order
      const cells = Array.from(stats.children).map((el) => (el.textContent ?? "").trim());
      for (let i = 0; i + 1 < cells.length; i += 2) {
        const [, score, modifier] = cells[i + 1].match(/^(\d+)\s*(\([^)]*\))?/) ?? [];
        const stat = doc.createElement("div");
        stat.className = "stat-block-ability-scores-stat";
        const name = doc.createElement("div");
        name.className = "stat-block-ability-scores-heading";
        name.textContent = cells[i];
        const data = doc.createElement("div");
        data.className = "stat-block-ability-scores-data";
        const scoreSpan = doc.createElement("span");
        scoreSpan.className = "stat-block-ability-scores-score";
        scoreSpan.textContent = score ?? cells[i + 1];
        const modifierSpan = doc.createElement("span");
        modifierSpan.className = "stat-block-ability-scores-modifier";
        modifierSpan.textContent = modifier ?? "";
        data.append(scoreSpan, " ", modifierSpan);
        stat.append(name, data);
        scores.append(stat);
      }
      stats.replaceWith(scores);
    }

    return copy;
  }

  #generateAbilities() {
    const abilityNodes = this.block.querySelector("div.stat-block-ability-scores");
    const abilities = this.npc.system.abilities;

    if (!abilityNodes || !abilities) {
      logger.warn(`Companion ${this.npc.name} is missing ability scores data, unable to parse abilities`);
      return;
    }

    abilityNodes.querySelectorAll("div.stat-block-ability-scores-stat").forEach((aNode) => {
      const ability = (aNode.querySelector("div.stat-block-ability-scores-heading") as HTMLElement).innerText.toLowerCase() as T5eAbility;

      const getFallbackAbility = () => {
        const dataNode = aNode.querySelector("div.stat-block-ability-scores-data");
        if (!dataNode) return "";
        const clone = dataNode.cloneNode(true) as HTMLElement;
        clone.getElementsByTagName("span")[0].innerHTML = "";
        return clone.innerText.trim();
      };

      const abilityScore = (aNode.querySelector("span.stat-block-ability-scores-score") as HTMLElement)?.innerText
        ?? getFallbackAbility();

      const value = Number.parseInt(abilityScore);
      // const mod = CONFIG.DDB.statModifiers.find((s) => s.value == value).modifier;

      abilities[ability]["value"] = value;
      // abilities[ability]["mod"] = mod;
    });
  }

  getBlockData(type: string): string | undefined {
    const subType = this.options.subType?.toLowerCase() ?? "";
    const block = Array.from(this.blockDatas).find((el) => {
      const elementName = el.innerText.trim();
      const elementStartsWith = elementName.startsWith(type);
      if (!elementStartsWith) return false;
      const header = el.getElementsByTagName("strong")[0].innerText.toLowerCase();
      if (header.includes("only") && !header.includes(subType)) return false;
      // An AC line can include a bonus for one form while its base applies to all.
      const isOnly = type !== "Armor Class" && elementName.toLowerCase().includes("only")
        ? elementName.toLowerCase().includes(subType)
        : true;
      return elementStartsWith && isOnly;
    });
    if (!block) return undefined;

    const clone = block.cloneNode(true) as HTMLElement;
    clone.getElementsByTagName("strong")[0].innerHTML = "";
    return clone.innerText.trim();
  }

  // savings throws
  #generateSavingThrows() {
    const saveString = this.getBlockData("Saving Throws");
    if (!saveString) return;

    const abilities = this.npc.system.abilities;
    if (!abilities) {
      logger.warn(`Companion ${this.npc.name} has no abilities data, unable to parse saving throws`);
      return;
    }

    const saves = saveString.split(",");

    saves.forEach((save) => {
      const ability = save.trim().split(" ")[0].toLowerCase() as T5eAbility;
      if (save.includes("plus PB") || save.includes("+ PB")) {
        abilities[ability]["proficient"] = 1;
      }
    });
  }

  #generateArmorClass() {
    const acString = this.getBlockData("Armor Class");
    if (!acString) return;

    this._handleAc(acString);
  }

  #generateProficiencyBonus() {
    const profString = (this.block.querySelector("p.Stat-Block-Styles_Stat-Block-Data-Last") as HTMLElement | null)?.innerText
      ?? this.getBlockData("Challenge");

    if (profString && profString.includes("equals your bonus")) {
      this.summons.match.proficiency = true;
    }
  }

  #generateHitPoints() {
    const hpString = this.getBlockData("Hit Points");
    if (!hpString) return;
    this._handleHitPoints(hpString);
  }

  #generateHitDie() {
    // (the beast has a number of Hit Dice [d8s] equal to your ranger level)
    // (the homunculus has a number of Hit Dice [d4s] equal to your artificer level)
    const hpString = this.getBlockData("Hit Points");
    if (!hpString || !hpString.includes("number of Hit Dice")) return;

    this._handleHitDice(hpString);
  }

  #generateSkills() {
    const skillString = this.getBlockData("Skills");
    if (!skillString) return;
    this._handleSkills(skillString);
  }

  #generateSize() {
    const data = this.block.querySelector("p.Stat-Block-Styles_Stat-Block-Metadata")?.innerHTML;

    if (!data) return;
    this._handleSize(data);
  }

  #generateType() {
    const data = this.block.querySelector("p.Stat-Block-Styles_Stat-Block-Metadata")?.innerHTML;
    if (!data) return;
    const typeName = data.split(",")[0].split(" ").pop()?.toLowerCase() ?? "";

    this._handleType(typeName);
  }

  #generateAlignment() {
    const data = this.block.querySelector("p.Stat-Block-Styles_Stat-Block-Metadata")?.innerHTML;
    // summoned spirits print only "Small beast", with no alignment after a comma
    if (!data || !data.includes(",")) return;
    const alignment = data.split(",").pop()?.toLowerCase().trim();

    this._handleAlignment(alignment);
  }

  // Damage Resistances acid (Water only); lightning and thunder (Air only); piercing and slashing (Earth only)
  // Damage Immunities poison; fire (Fire only)
  // Damage Immunities necrotic, poison
  // Condition Immunities exhaustion, frightened, paralyzed, poisoned
  #generateImmunities() {
    const data = this.getBlockData("Damage Immunities");
    if (!data) return;

    this._handleDamageImmunities(data);
  }

  #generateResistances() {
    const data = this.getBlockData("Damage Resistances");
    if (!data) return;

    this._handleDamageResistances(data);
  }

  #generateVulnerabilities() {
    const data = this.getBlockData("Damage Vulnerabilities");
    if (!data) return;

    this._handleDamageVulnerabilities(data);
  }

  // Condition Immunities exhaustion, frightened, paralyzed, poisoned
  #generateConditions() {
    const data = this.getBlockData("Condition Immunities");
    if (!data) return;

    this._handleConditions(data);
  }

  #generateSenses() {
    const data = this.getBlockData("Senses");
    if (!data) return;

    this._handleSenses(data);
  }

  #generateLanguages() {
    const data = this.getBlockData("Languages");
    if (!data) return;

    this._handleLanguages(data);
  }

  #generateSpeed() {
    const data = this.getBlockData("Speed");
    if (!data) return;

    this._handleSpeed(data);
  }

  /** The Challenge line, which DDB styles as the last data line of the block. */
  #getChallengeText(): string | null {
    const line = Array.from(this.block.querySelectorAll("p.Stat-Block-Styles_Stat-Block-Data, p.Stat-Block-Styles_Stat-Block-Data-Last"))
      .find((el) => (el.textContent ?? "").trim().startsWith("Challenge"));
    return line ? (line.textContent ?? "").trim().replace(/^Challenge/, "").trim() : null;
  }

  #generateStatBlockOverrides() {
    this._addStatBlockOverrides({
      ac: this.getBlockData("Armor Class"),
      hp: this.getBlockData("Hit Points"),
      speed: this.getBlockData("Speed"),
      tag: this.block.querySelector("p.Stat-Block-Styles_Stat-Block-Metadata")?.textContent ?? null,
      challenge: this.#getChallengeText(),
      vulnerabilities: this.getBlockData("Damage Vulnerabilities"),
      resistances: this.getBlockData("Damage Resistances"),
      immunities: this.getBlockData("Damage Immunities"),
      conditionImmunities: this.getBlockData("Condition Immunities"),
    });
  }

  async _processFeatureElement(element: HTMLElement, featType: TDDBMonsterActionType): Promise<{ next: HTMLElement | null; featType: TDDBMonsterActionType }> {
    const next = element.nextElementSibling as HTMLElement | null;

    if (!next) return { next, featType };

    switch (next.innerText.trim().toLowerCase()) {
      case "action":
      case "actions":
        logger.debug("Companion parsing switching to actions");
        return { next, featType: "action" };
      case "reaction":
      case "reactions":
        logger.debug("Companion parsing switching to reactions");
        return { next, featType: "reaction" };
      case "bonus actions":
      case "bonus":
      case "bonus action":
        logger.debug("Companion parsing switching to bonus actions");
        return { next, featType: "bonus" };
      // no default
    }

    const subType = this.options.subType?.toLowerCase() ?? "";
    const features = await this.getFeature(next.outerHTML, featType);
    features.forEach((feature) => {
      if (this.removeSplitCreatureActions && feature.name.toLowerCase().includes("only")
        && feature.name.toLowerCase().includes(subType)
      ) {
        if (this.removeCreatureOnlyNames) feature.name = feature.name.split("only")[0].split("(")[0].trim();
        this.npc.items.push(feature);
      } else if (!this.removeSplitCreatureActions || !feature.name.toLowerCase().includes("only")) {
        this.npc.items.push(feature);
      }
      if (foundry.utils.getProperty(feature, "flags.ddbimporter.levelBonus")) {
        this.summons.bonuses.attackDamage = "@item.level";
        this.summons.bonuses.saveDamage = "@item.level";
      }
      if (foundry.utils.getProperty(feature, "flags.ddbimporter.profBonus")) {
        this.summons.bonuses.attackDamage = "@prof";
      }
    });
    return { next, featType };
  }

  async #generateFeatures() {

    const data = this.block.querySelector("p.Stat-Block-Styles_Stat-Block-Data-Last");
    if (!data) {
      logger.error(`Unable to parse ${this.npc.name} features and actions`, { this: this });
      return;
    }

    let now = data as HTMLElement | null;
    let featType: TDDBMonsterActionType = "special";
    while (now !== null) {
      const result = await this._processFeatureElement(now, featType);
      now = result.next;
      featType = result.featType;
    }
  }


  override async _generate() {
    this.#generateSize();
    this.#generateType();
    this.#generateAbilities();
    this.#generateSavingThrows();
    this.#generateArmorClass();
    this.#generateProficiencyBonus();
    this.#generateHitPoints();
    this.#generateHitDie();
    this.#generateSkills();
    this.#generateImmunities();
    this.#generateResistances();
    this.#generateVulnerabilities();
    this.#generateConditions();
    this.#generateAlignment();
    this.#generateSenses();
    this.#generateLanguages();
    this.#generateSpeed();
    this.#generateStatBlockOverrides();
    await this.#generateFeatures();
  }

}
