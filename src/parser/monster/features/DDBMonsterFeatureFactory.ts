import { utils, logger } from "../../../lib/_module";
import { DICTIONARY } from "../../../config/_module";
import DDBMonster from "../../DDBMonster";
import DDBMonsterFeature from "./DDBMonsterFeature";
interface IFeatureTextStore {
  action: string;
  reaction: string;
  bonus: string;
  mythic: string;
  lair: string;
  legendary: string;
  special: string;
  villain: string;
  unexpected?: string | null;
}

interface IFeatureBlockOptions {
  html: string;
  ddbMonster: DDBMonster;
  type: TDDBMonsterActionType;
  titleHTML?: string;
  fullName?: string;
  actionCopy?: boolean;
  sort?: number;
  hideDescription?: boolean;
  updateExisting?: boolean;
}

interface IFeatureBlock {
  name: string;
  options: IFeatureBlockOptions;
}

interface IResourceStore {
  lair: I5eLairResource;
  legendary: I5eLegendaryResource;
  resistance: I5eLegendaryResource;
}

interface IDDBMonsterFeatureFactory {
  ddbMonster: DDBMonster;
  hideDescription?: boolean | null;
  updateExisting?: boolean | null;
}

export default class DDBMonsterFeatureFactory {

  ddbMonster: DDBMonster;
  hideDescription: boolean | null;
  updateExisting: boolean | null;
  characterDescription: IFeatureTextStore;
  html: IFeatureTextStore;
  resources: IResourceStore;
  features: Record<TDDBMonsterActionType, DDBMonsterFeature[]>;
  featureBlocks: Record<TDDBMonsterActionType, IFeatureBlock[]>;
  gear: string[] = [];
  /** Legendary copies waiting for finishLegendaryCopies. */
  #legendaryCopies: { copy: DDBMonsterFeature; original: DDBMonsterFeature; optionHtml: string | null }[] = [];

  // some monsters now have [rollable] tags - if these exist we need to parse them out
  // in the future we may be able to use them, but not consistent yet
  static replaceRollable(text: string) {
    const rollableRegex = new RegExp(/(\[rollable\])([^;]*);(.*)(\[\/rollable\])/g);
    return text.replaceAll(rollableRegex, "$2");
  }

  constructor({ ddbMonster, hideDescription = null, updateExisting = null }: IDDBMonsterFeatureFactory) {
    this.ddbMonster = ddbMonster;

    this.hideDescription = hideDescription;
    this.updateExisting = updateExisting;

    this.featureBlocks = {
      action: [],
      reaction: [],
      bonus: [],
      mythic: [],
      lair: [],
      legendary: [],
      special: [],
      villain: [],
    };

    this.features = {
      action: [],
      reaction: [],
      bonus: [],
      mythic: [],
      lair: [],
      legendary: [],
      special: [],
      villain: [],
    };

    this.characterDescription = {
      action: "",
      reaction: "",
      bonus: "",
      mythic: "",
      lair: "",
      legendary: "",
      special: "",
      villain: "",
      unexpected: null,
    };

    this.html = {
      action: "",
      reaction: "",
      bonus: "",
      mythic: "",
      lair: "",
      legendary: "",
      special: "",
      villain: "",
    };

    this.resources = {
      legendary: {
        value: 3,
        max: 3,
      },
      lair: {
        value: false,
        initiative: null,
      },
      resistance: {
        value: 0,
        max: 0,
      },
    };

    // this.resistance = {};
  }

  getFeatures(type: TDDBMonsterActionType) {
    return this.features[type].map((feature) => foundry.utils.deepClone(feature.data));
  }

  get actions() {
    return this.getFeatures("action");
  }

  get reactions() {
    return this.getFeatures("reaction");
  }

  get bonus() {
    return this.getFeatures("bonus");
  }

  get mythic() {
    return this.getFeatures("mythic");
  }

  get lair() {
    return this.getFeatures("lair");
  }

  get legendary() {
    return this.getFeatures("legendary");
  }

  get special() {
    return this.getFeatures("special");
  }

  get villain() {
    return this.getFeatures("villain");
  }

  #buildDom(type: TDDBMonsterActionType) {
    const dom = utils.htmlToDocumentFragment(this.html[type]);
    dom.childNodes.forEach((node) => {
      if (node.textContent == "\n" || node.textContent == "\r\n") {
        dom.removeChild(node);
      }
    });
    return dom;
  }

  /**
   * The node holding a special trait's title. 2024 save traits italicise the save label with
   * the title, "<em><strong>Stench.</strong> Constitution Saving Throw:</em>", so the emphasis
   * alone would name the trait "Stench Constitution Saving Throw:" and no name-keyed enricher
   * would ever match it.
   */
  static specialTraitTitle(emphasis: Element): Element {
    if (!(/Saving Throw:\s*$/).test((emphasis.textContent ?? "").trim())) return emphasis;
    return emphasis.querySelector("strong") ?? emphasis;
  }

  /**
   * Headings DDB prints in markup the feature split cannot read: a heading whose first letter sits
   * outside its italics ("<strong>C<em>hromatic Ray.</em></strong>"), and a heading after a blank
   * line inside another feature's paragraph ("conjure fey<br /><br /><em><strong>Balm of the Summer
   * Court.</strong></em> ..."), in either nesting, which starts a paragraph of its own.
   */
  static normalizeHeadingMarkup(html: string): string {
    return html
      .replace(/<strong>([A-Z])<em>([^<]+)<\/em><\/strong>/g, "<strong><em>$1$2</em></strong>")
      .replace(/<br ?\/?>\s*<br ?\/?>\s*(?=<em><strong>|<strong><em>)/g, "</p><p>");
  }

  /**
   * A special trait's title opens its paragraph. Italics later in it are a book or spell name ("*
   * Spell from <em>Xanathar's Guide to Everything</em>" under a spell list), not a trait.
   */
  static titleOpensParagraph(paragraph: string, title: string): boolean {
    return paragraph.trim().startsWith(title.trim());
  }

  static EM_STRONG_EXCEPTIONS = [
    "Yeenoghu",
  ];

  static namePassMatch(name: string) {
    const regex = /^(\d+)[–-–−](\d+)/;
    const rollMatch = regex.test(name);

    if (rollMatch) return true;

    // a bare list number titles an entry of the previous action's table, "<strong><em><strong>1:</strong></em></strong>
    // <strong>Charm Ray.</strong>" (Xanathar in Beadle & Grimm's), never an action of its own
    if ((/^\d+:?$/).test(name)) return true;

    const regexSpell = /^At will:|^(\d+)\/Day/i;
    const spellMatch = regexSpell.test(name);

    if (spellMatch) return true;
    return DDBMonsterFeatureFactory.spellListLine(name);
  }

  /**
   * A line of a spellcasting list printed with a bold heading of its own ("<strong>Cantrips (at
   * will):</strong> druidcraft, ...", "<strong>1st level (4 slots):</strong> ...", "At will:", "3/day
   * each:"). It belongs to the spellcasting feature above it, never a feature of its own. The
   * legendary "Cantrip" and "Cantrip (Costs 1 Action)" are actions, not list lines.
   */
  static spellListLine(name: string): boolean {
    return (/^(?:cantrips?\s*\(at[- ]will\)|at[- ]will|\d+\/day(?: each)?|\d+(?:st|nd|rd|th)[- ]level\s*\(\d+\s+slots?\)):?$/i).test(name.trim());
  }

  #generateActionActions(type: TDDBMonsterActionType) {
    const splitActions1 = this.html[type].split("<h3>Roleplaying Information</h3>");
    if (splitActions1.length > 1) {
      this.characterDescription[type] = `<h3>Roleplaying Information</h3>${splitActions1[1]}`;
    }
    const splitActions2 = splitActions1[0].split("<h3>Villain Actions</h3>");
    if (splitActions2.length > 1) {
      this.html.villain = splitActions2[1];
    }

    this.html[type] = splitActions2[0];

    const dom = this.#buildDom(type);

    // build out skeleton actions
    dom.querySelectorAll("p").forEach((node) => {
      const pDom = utils.htmlToDocumentFragment(node.outerHTML);
      const query = pDom.querySelector("em strong") ?? pDom.querySelector("strong em");
      if (!query) return;
      let name = query.textContent.trim().replace(/\./g, "");
      name = DDBMonsterFeatureFactory.splitName(name, node.textContent);
      if (DDBMonsterFeatureFactory.namePassMatch(name)) return;
      const action = { name, options: { html: "", ddbMonster: this.ddbMonster, type, titleHTML: query.outerHTML, fullName: query.textContent } };
      this.featureBlocks[type].push(action);
    });

    // there is inconsistent formatting
    if (this.featureBlocks[type].length == 0) {
      dom.querySelectorAll("p").forEach((node) => {
        const pDom = utils.htmlToDocumentFragment(node.outerHTML);
        const query = pDom.querySelector("strong");
        if (!query) return;
        let name = query.textContent.trim().replace(/\./g, "");
        name = DDBMonsterFeatureFactory.splitName(name, node.textContent);
        if (DDBMonsterFeatureFactory.namePassMatch(name)) return;
        const action = { name, options: { html: "", ddbMonster: this.ddbMonster, type, titleHTML: query.outerHTML, fullName: query.textContent } };
        this.featureBlocks[type].push(action);
      });
    }

    // there is inconsistent formatting
    if (this.featureBlocks[type].length == 0) {
      dom.querySelectorAll("p").forEach((node) => {
        const pDom = utils.htmlToDocumentFragment(node.outerHTML);
        const query = pDom.querySelector("b");
        if (!query) return;
        let name = query.textContent.trim().replace(/\./g, "");
        name = DDBMonsterFeatureFactory.splitName(name, node.textContent);
        if (DDBMonsterFeatureFactory.namePassMatch(name)) return;
        const action = { name, options: { html: "", ddbMonster: this.ddbMonster, type, titleHTML: query.outerHTML, fullName: query.textContent } };
        this.featureBlocks[type].push(action);
      });
    }


    // there is inconsistent formatting
    if (this.featureBlocks[type].length == 0) {
      dom.querySelectorAll("p").forEach((node) => {
        const pDom = utils.htmlToDocumentFragment(node.outerHTML);
        const title = pDom.textContent.split(".")[0];
        const name = title.trim();
        if (name && name.length > 0) {
          if (DDBMonsterFeatureFactory.namePassMatch(name)) return;
          const pDomOuter = foundry.utils.getProperty(pDom, "outerHTML") as string | undefined;
          const titleHTML = pDomOuter ? pDomOuter.split(".")[0] : undefined;
          const action = { name, options: { html: "", ddbMonster: this.ddbMonster, type, titleHTML } };
          this.featureBlocks[type].push(action);
        }
      });
    }

    // homebrew fun
    if (this.featureBlocks[type].length == 0) {
      dom.querySelectorAll("div").forEach((node) => {
        const pDom = utils.htmlToDocumentFragment(node.outerHTML);
        const title = pDom.textContent.split(".")[0];
        const name = title.trim();
        if (name && name.length > 0) {
          const pDomOuter = foundry.utils.getProperty(pDom, "outerHTML") as string | undefined;
          const titleHTML = pDomOuter ? pDomOuter.split(".")[0] : undefined;
          const action = { name, options: { html: "", ddbMonster: this.ddbMonster, type, titleHTML } };
          this.featureBlocks[type].push(action);
        }
      });
    }

    let action = this.featureBlocks[type][0];

    dom.childNodes.forEach((node) => {
      const nodeText = node.textContent ?? "";
      const nodeContextSplit = nodeText.split(".");
      const nodeName = nodeContextSplit[0].trim();
      const longNodeName = (nodeContextSplit.length > 2 && nodeContextSplit[1].trim().startsWith("("))
        ? `${nodeName} ${nodeContextSplit[1].trim()}`
        : nodeName;
      let switchAction = this.featureBlocks[type].find((act) => nodeName === act.name || longNodeName === act.name);

      if (!switchAction) {
        switchAction = this.featureBlocks[type].find((act) =>
          act.options?.fullName
          && nodeText.startsWith(act.options.fullName),
        );
      }
      let startFlag = false;
      if (switchAction) {
        action = switchAction;
        if (action.options.html === "") {
          startFlag = true;
        }
      }

      if (!action) return;

      if ("outerHTML" in node && node.outerHTML) {
        let outerHTML = `${node.outerHTML}`;
        if (switchAction && startFlag) {
          const replaceName = (foundry.utils.getProperty(action, "fullName") ?? nodeName) as string;
          outerHTML = outerHTML.replace(replaceName, "");
          const titleDom = utils.htmlToDocumentFragment(outerHTML);
          if (titleDom.textContent.startsWith(".")) outerHTML = outerHTML.replace(".", "");
          if (titleDom.textContent.startsWith(" .")) outerHTML = outerHTML.replace(" .", "");
        }
        action.options.html += outerHTML;
      }
    });
  }

  #generateLairActions(type: TDDBMonsterActionType = "lair") {
    const dom = this.#buildDom(type);

    if (this.ddbMonster.is2014) {
      const defaultAction = { name: "Lair Actions", options: { html: "", ddbMonster: this.ddbMonster, type } };
      this.featureBlocks[type].push(defaultAction);

    }
    dom.querySelectorAll("h4").forEach((node) => {
      const name = node.textContent.trim();
      if (name !== "") {
        const action = { name, options: { html: "", ddbMonster: this.ddbMonster, type } };
        if (node.textContent == "Lair Actions" || node.textContent == "") {
          return;
        }
        this.featureBlocks[type].push(action);
      }
    });

    dom.querySelectorAll("h3").forEach((node) => {
      const name = node.textContent.trim();
      if (name !== "") {
        const action = { name, options: { html: "", ddbMonster: this.ddbMonster, type } };
        if (node.textContent == "Lair Actions" || action.name == "") {
          return;
        }
        this.featureBlocks[type].push(action);
      }
    });

    let actionType = "Lair Actions";
    let action: IFeatureBlock = this.featureBlocks[type].find((act) => act.name == actionType)
      ?? this.featureBlocks[type][0];

    dom.childNodes.forEach((node) => {
      // const switchAction = dynamicActions.find((act) => act.name == node.textContent);
      const nodeText = node.textContent ?? "";
      const nodeName = nodeText.split(".")[0].trim();
      const switchAction = this.featureBlocks[type].find((act) => nodeName === act.name);
      let startFlag = false;
      if (switchAction) {
        actionType = nodeText;
        action = switchAction;
        if (action.options.html === "") startFlag = true;
      }
      if ("outerHTML" in node && node.outerHTML) {
        let outerHTML = node.outerHTML as string;
        if (switchAction && startFlag) {
          outerHTML = outerHTML.replace(`${nodeName}.`, "");
        }
        action.options.html += outerHTML;
      }

      const initiativeMatch = nodeText.match(/initiative count (\d+)/);
      this.resources.lair = {
        value: true,
        initiative: null,
      };
      if (initiativeMatch) {
        this.resources.lair.initiative = parseInt(initiativeMatch[1]);
      }
    });
  }

  /**
   * A bold "Legendary Action Uses: 1." heading opens the block's preamble rather than naming an
   * option, so it stays in the base Legendary Actions feat.
   */
  static isLegendaryPreambleHeading(name: string): boolean {
    return (/^Legendary Action Uses\b/i).test(name);
  }

  /**
   * The legendary action count a block states: 2014 "can take 3 legendary actions" (or "three"),
   * 2024 "Legendary Action Uses: 3 (4 in Lair)". Only the base count is read; the lair or domain
   * count is dnd5e's own inside-lair adjustment (see hasLairBonus).
   */
  static legendaryActionCount(text: string): number | null {
    const match = (/can take (\w+) legendary actions|Legendary Action Uses:\s*(\d+)/i).exec(text);
    const count = match?.[1] ?? match?.[2];
    if (!count) return null;
    const value = Number.isNaN(Number(count))
      ? DICTIONARY.numbers.find((entry) => entry.natural === count.toLowerCase())?.num
      : Number(count);
    return value ?? null;
  }

  /**
   * A legendary count that grows by one in the monster's lair or domain: "Legendary Resistance
   * (3/Day, or 4/Day in Lair)", "Legendary Action Uses: 3 (4 in Domain)". dnd5e adds that one to
   * both counts (and to the CR for XP) when `resources.lair.value` is set and the GM marks the
   * monster inside, so the flag must be set even for a monster with no lair actions.
   */
  static hasLairBonus(text: string): boolean {
    return (/Legendary Resistance \(\d+\/Day, or \d+\/Day in (?:its )?(?:Lair|Domain)\)|Legendary Action Uses:\s*\d+\s*\(\d+ in (?:its )?(?:Lair|Domain)\)/i).test(text);
  }

  /** A legendary option's cost at the end of its heading: "(Costs 2 Actions)", "(Cost 3 Uses)", "(2 Actions)". */
  static LEGENDARY_COST = /\s*\((?:costs? \d+ (?:actions?|uses?)|\d+ actions?)\)$/i;

  /**
   * The cost printed right after a legendary action's bold heading, outside it: "Psychic Drain
   * (Costs 2 Actions)." or "Paralyzing Touch. (Costs 2 Actions)". Null when the heading has none.
   */
  static legendaryHeadingCost(node: Element): string | null {
    const heading = node.textContent ?? "";
    const paragraph = node.closest("p")?.textContent ?? node.parentElement?.textContent ?? "";
    const start = paragraph.indexOf(heading);
    if (heading.trim() === "" || start < 0) return null;
    const after = paragraph.slice(start + heading.length);
    return after.match(/^\s*\.?\s*(\((?:costs? \d+ (?:actions?|uses?)|\d+ actions?)\))/i)?.[1] ?? null;
  }

  /**
   * The legendary option's text as a plain paragraph, "<p><strong>Wave (Costs 2 Actions).</strong>
   * Gar makes one attack with Wave with advantage.</p>": everything after its heading up to the next
   * heading in the same paragraph or list item (options split by "<br>" share one paragraph), or the
   * end of it. A heading is bold text opening the container or a line after a "<br>"; bold inside
   * the prose is kept. Null when nothing follows the heading.
   */
  static legendaryOptionHtml(node: Element): string | null {
    const container = node.closest("p, li");
    const normalize = (value: string | null | undefined) => (value ?? "").replace(/\s+/g, " ").trim();
    const heading = normalize(node.textContent);
    if (!container || heading === "") return null;
    // the outermost wrapper holding only the heading, "<em><strong>Claw.</strong></em>"
    const wrapper = (strong: Element): Element => {
      let current = strong;
      while (current.parentElement && current.parentElement !== container
        && normalize(current.parentElement.textContent) === normalize(strong.textContent)) {
        current = current.parentElement;
      }
      return current;
    };
    const opensLine = (element: Element) => {
      let previous = element.previousSibling;
      while (previous && previous.nodeType === 3 && normalize(previous.textContent) === "") previous = previous.previousSibling;
      return !previous || previous.nodeName === "BR";
    };
    const start = wrapper(node);
    const next = [...container.querySelectorAll("strong")]
      .map((strong) => wrapper(strong))
      .find((candidate) => candidate !== start
        && (start.compareDocumentPosition(candidate) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0
        && candidate.parentElement === container
        && normalize(candidate.textContent) !== ""
        && opensLine(candidate));
    const range = container.ownerDocument.createRange();
    range.setStartAfter(start);
    if (next) range.setEndBefore(next);
    else range.setEnd(container, container.childNodes.length);
    let rest = normalize(range.toString());
    // "<strong>Claw Attack</strong>. Isperia ..." prints the heading's period outside it
    const punctuation = rest.match(/^[.:]/)?.[0] ?? "";
    rest = rest.slice(punctuation.length).trim();
    if (rest === "") return null;
    const escape = (value: string) => value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
    return `<p><strong>${escape(heading)}${punctuation}</strong> ${escape(rest)}</p>`;
  }

  /**
   * Finish a parsed legendary copy of an action. The copy carries the action's own description, so
   * the legendary option's wording ("with advantage", "if available", "changes into hybrid form and
   * then makes one Bite attack") heads it. An action spending its own uses (a recharge, "3/Day")
   * shares them with the copy: the copy drops its duplicated pool and spends the action's through
   * a `type:identifier` target, which dnd5e re-links to the item and which survives the item id
   * changes of a re-import. The copy takes a distinct identifier so the target can't resolve to it;
   * when another item already shares the action's type and identifier the copy is left alone. An
   * option that recharges the action before using it spends nothing of the action's.
   */
  static finishLegendaryCopy(
    copy: I5eWeaponItem | I5eFeatItem,
    original: I5eWeaponItem | I5eFeatItem,
    optionHtml: string | null,
    { identifierShared = false }: { identifierShared?: boolean } = {},
  ) {
    if (optionHtml) {
      // a hidden description keeps the stat block text in its secret section
      const description = copy.system.description.value ?? "";
      const anchor = [`<section class="secret">`, `<div class="ddb">`].find((tag) => description.includes(tag));
      copy.system.description.value = anchor
        ? description.replace(anchor, () => `${anchor}\n${optionHtml}`)
        : `${optionHtml}\n${description}`;
    }

    const identifier = original.system.identifier;
    if (!identifier || !original.system.uses?.max) return;
    // "Illmarrow recharges her Poison Breath and uses it" works whether or not the action is spent,
    // so the copy only loses the duplicated pool it never spends
    const actionName = (copy.name ?? "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    if (actionName !== "" && new RegExp(`\\brecharges? (?:(?:its|his|her|their|the) )?${actionName}\\b`, "i").test(optionHtml ?? "")) {
      copy.system.uses = { max: "", spent: 0, recovery: [] };
      for (const activity of Object.values(copy.system.activities)) {
        if (!activity.consumption?.targets) continue;
        activity.consumption.targets = activity.consumption.targets.filter((target) => !(target.type === "itemUses" && !target.target));
      }
      return;
    }
    // another item of the same type and identifier could take the target
    if (identifierShared) return;
    let shared = false;
    for (const [id, activity] of Object.entries(copy.system.activities)) {
      const ownUses = (original.system.activities[id]?.consumption?.targets ?? [])
        .filter((target) => target.type === "itemUses" && !target.target);
      if (ownUses.length === 0 || !activity.consumption) continue;
      const targets = (activity.consumption.targets ?? []).filter((target) => !(target.type === "itemUses" && !target.target));
      activity.consumption.targets = [
        ...targets,
        ...ownUses.map((target) => ({ ...foundry.utils.deepClone(target), target: `${original.type}:${identifier}` })),
      ];
      shared = true;
    }
    if (!shared) return;
    copy.system.identifier = `${identifier}-legendary`;
    copy.system.uses = { max: "", spent: 0, recovery: [] };
  }

  #generateLegendaryActions(type: TDDBMonsterActionType) {
    const dom = this.#buildDom(type);

    // Base feat
    const feat = { name: "Legendary Actions", options: { html: "", ddbMonster: this.ddbMonster, type, actionCopy: false } };
    feat.options.html = `${this.html[type]}`;
    this.featureBlocks[type].push(feat);


    // build out skeleton actions
    dom.querySelectorAll("strong").forEach((node, i) => {
      const name = node.textContent.trim().replace(/\.$/, "").trim();
      if (DDBMonsterFeatureFactory.isLegendaryPreambleHeading(name)) return;
      const action = { name, options: { html: "", ddbMonster: this.ddbMonster, type, actionCopy: false, sort: i + 1 } };
      // "<strong>Extract Brain (Costs 2 Actions).</strong> The lich uses Extract Brain." names the
      // action without its cost
      const baseName = name.replace(DDBMonsterFeatureFactory.LEGENDARY_COST, "").trim();

      const actionMatch = this.features["action"].concat(
        this.features.reaction,
        this.features.reaction,
        this.features.bonus,
      ).find((mstAction) => [name, baseName].some((candidate) =>
        candidate == mstAction.name
        || candidate == `${mstAction.name} Attack`
        || candidate == `${mstAction.name}`.split("(", 1)[0].trim()
        || candidate == `${mstAction.name} Attack`.split("(", 1)[0].trim(),
      ));

      if (actionMatch) {
        // a copy parses the action's own text, so a cost printed after the legendary heading
        // ("<strong>Paralyzing Touch.</strong> (Costs 2 Actions)") is carried in its full name
        const cost = DDBMonsterFeatureFactory.legendaryHeadingCost(node);
        const dupFeature = new DDBMonsterFeature(name, {
          ddbMonster: this.ddbMonster,
          html: actionMatch.html,
          type,
          actionCopy: true,
          ...(cost ? { fullName: `${name} ${cost}` } : {}),
        });
        dupFeature.data = foundry.utils.deepClone(actionMatch.data);
        dupFeature.data._id = foundry.utils.randomID();
        dupFeature.data.name = baseName; // the heading's name without its cost
        this.#legendaryCopies.push({ copy: dupFeature, original: actionMatch, optionHtml: DDBMonsterFeatureFactory.legendaryOptionHtml(node) });
        const legendaryIds = DDBMonsterFeature.legendaryCopyActivityIds(dupFeature.data.system.activities);
        for (const id of legendaryIds) {
          const activation = dupFeature.data.system.activities[id].activation;
          if (activation) activation.type = "legendary";
        }
        dupFeature.data.sort = i + 1;
        this.features[type].push(dupFeature);
        action.options.actionCopy = true;
        action.options.sort = i + 1;
      }
      this.featureBlocks[type].push(action);

    });

    // the base feat pushed above guarantees a match
    let action: IFeatureBlock = this.featureBlocks[type].find((act) => act.name == "Legendary Actions") ?? feat;

    DDBMonsterFeatureFactory.listItemsAsParagraphs(dom)
      .forEach((node) => {
      // check for action numbers
      // can take 3 legendary actions
        let startFlag = false;
        const nodeText = node.textContent ?? "";
        const actionCount = DDBMonsterFeatureFactory.legendaryActionCount(nodeText);
        if (actionCount !== null) {
          this.resources.legendary.value = actionCount;
          this.resources.legendary.max = actionCount;
        }
        if (DDBMonsterFeatureFactory.hasLairBonus(nodeText)) this.resources.lair.value = true;

        const nodeName = nodeText.split(".")[0].trim();
        // "<strong>Psychic Drain</strong> (Costs 2 Actions). One creature ..." prints its cost
        // outside the heading, before the period
        const headingName = nodeName.replace(DDBMonsterFeatureFactory.LEGENDARY_COST, "");
        const switchAction = this.featureBlocks[type].find((act) => nodeName === act.name || headingName === act.name);
        if (action.name !== "Legendary Actions" || switchAction) {

          if (switchAction) {
            action = switchAction;
            if (action.options.html === "") {
              startFlag = true;
            }
          }

          if (action.options.actionCopy) return;
          if ("outerHTML" in node && node.outerHTML) {
            let outerHTML = node.outerHTML as string;
            if (switchAction && startFlag) {
              // the cost stays at the head of the text, where the cost reader finds it
              outerHTML = headingName === nodeName
                ? outerHTML.replace(`${nodeName}.`, "")
                : outerHTML.replace(headingName, "");
            }
            action.options.html += outerHTML;
          }
        }
      });
  }

  /**
   * A block's top-level nodes, each item of a top-level option list read as a paragraph of its own.
   * A few stat blocks print their legendary options as a list ("<ul><li><em><strong>Saber.</strong>
   * </em> The lord makes a saber attack.</li><li>..."), and the list as one node would hand every
   * option's text to the first. Only a list whose every item opens with a bold heading is one; any
   * other list (the steps of one option) stays whole with the option it follows.
   */
  static listItemsAsParagraphs(dom: DocumentFragment): ChildNode[] {
    const nodes: ChildNode[] = [];
    dom.childNodes.forEach((node) => {
      if (node.nodeName !== "UL" && node.nodeName !== "OL") {
        nodes.push(node);
        return;
      }
      const items = Array.from((node as Element).children).filter((child) => child.nodeName === "LI");
      const opensWithHeading = (item: Element) => {
        const lead = item.children.length === 1 && item.firstElementChild?.nodeName === "P" ? item.firstElementChild : item;
        const first = lead.firstChild;
        const leadingText = first && first.nodeType === 3 ? (first.textContent ?? "").trim() : "";
        return leadingText === "" && ["STRONG", "EM", "B"].includes(lead.firstElementChild?.nodeName ?? "")
          && (lead.firstElementChild?.textContent ?? "").trim() !== "";
      };
      if (items.length === 0 || !items.every(opensWithHeading)) {
        nodes.push(node);
        return;
      }
      for (const item of items) {
        const paragraph = item.ownerDocument.createElement("p");
        // "<li><p>...</p></li>" keeps its one paragraph rather than nesting it
        const lone = item.children.length === 1 && item.firstElementChild?.nodeName === "P" ? item.firstElementChild : null;
        paragraph.innerHTML = (lone ?? item).innerHTML;
        nodes.push(paragraph);
      }
    });
    return nodes;
  }

  /**
   * The names an action can call this monster by: "Anthracia, Princess of Venom" is "Anthracia",
   * "Canon Athenodorus" is "Athenodorus", "Argan Rael" is also "Argan".
   */
  static #memberNames(name: string): string[] {
    const base = name.split(",")[0].trim();
    const titled = (/^(?:Lady|Lord|Prince|Princess|Canon|Sir|Dame|King|Queen)\s+(.+)$/).exec(base);
    const bare = titled ? titled[1] : base;
    const names = new Set([base, bare]);
    if (!bare.startsWith("The ")) names.add(bare.split(/\s+/)[0]);
    return [...names].filter((entry) => entry.length > 2);
  }

  /**
   * A villain party's actions for this member, as a villain block: the party's preamble and the
   * actions whose first sentence names this monster.
   *
   * MCDM villain parties ("The Wilderkith have five villain party actions") print the block in each
   * member's lore under "<Party> Villain Actions", and each action is taken by the member it names
   * ("Logger waves their tendrils wildly"), who must be present to take it. Only a monster with no
   * villain block of its own is read.
   */
  generatePartyVillainActions(lore: string): void {
    if (this.html.villain.trim() !== "" || !lore) return;
    const heading = (/<h3>[^<]*? Villain Actions<\/h3>/).exec(lore);
    if (!heading) return;
    const rest = lore.slice(heading.index + heading[0].length);
    const block = rest.split(/<h3[\s>]/)[0];
    const paragraphs = block.match(/<p\b[^>]*>[\s\S]*?<\/p>/g) ?? [];
    const isAction = (paragraph: string) => (/^\s*Action \d+:/).test(utils.stripHtml(paragraph));
    const preamble = paragraphs.filter((paragraph) => !isAction(paragraph));
    const names = DDBMonsterFeatureFactory.#memberNames(this.ddbMonster.source.name ?? "");
    const own = paragraphs.filter((paragraph) => {
      if (!isAction(paragraph)) return false;
      const text = utils.stripHtml(paragraph).replace(/^\s*Action \d+:[^.!?]*[.!?]\s*/, "");
      const firstSentence = text.split(/(?<=[.!?])\s/)[0];
      return names.some((name) => new RegExp(`\\b${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`).test(firstSentence));
    });
    if (own.length === 0) return;
    this.html.villain = [...preamble, ...own].join("\n");
  }

  #generateVillainActions(type: TDDBMonsterActionType = "villain") {
    const dom = this.#buildDom(type);

    // Base feat
    const feat = { name: "Villain Actions", options: { html: "", ddbMonster: this.ddbMonster, type, actionCopy: false } };
    feat.options.html = `${this.html[type]}`;
    this.featureBlocks[type].push(feat);

    // build out skeleton actions
    dom.querySelectorAll("strong").forEach((node) => {
      const name = node.textContent.trim().replace(/\.$/, "").trim();
      const action = { name, options: { html: "", ddbMonster: this.ddbMonster, type, actionCopy: false } };

      this.featureBlocks[type].push(action);
    });

    // the base feat pushed above guarantees a match
    let action: IFeatureBlock = this.featureBlocks[type].find((act) => act.name == "Villain Actions") ?? feat;

    dom.childNodes
      .forEach((node) => {
        let startFlag = false;

        const nodeText = node.textContent ?? "";
        const nameRegex = /^Action (.)+?[.!?]/;
        const actionMatch = nodeText.match(nameRegex);
        const nodeName = actionMatch ? actionMatch[0].split(".")[0].trim() : nodeText.split(".")[0].trim();
        const switchAction = this.featureBlocks[type].find((act) => nodeName === act.name);

        if (action.name !== "Villain Actions" || switchAction) {

          if (switchAction) {
            action = switchAction;
            if (action.options.html === "") {
              startFlag = true;
            }
          }

          if ("outerHTML" in node && node.outerHTML) {
            let outerHTML = node.outerHTML as string;
            if (switchAction && startFlag) {
              outerHTML = outerHTML.replace(`${nodeName}.`, "").replace(`${nodeName}`, "");
            }
            action.options.html += outerHTML;
          }
        }
      });
  }

  /** A heading's name, without the colon some headings close on ("Heightened Spell:"). */
  static splitName(name: string, nodeText: string) {
    return DDBMonsterFeatureFactory.#splitName(name, nodeText).replace(/\s*:$/, "");
  }

  static #splitName(name: string, nodeText: string) {
    if (!name.includes("Spell;") && !name.includes("Psionics;") && !name.includes("Mythic Trait;")) {
      const split = name.split(";");
      if (split.length > 1 && split[0].includes("(") && !split[0].includes(")")) {
        return name.trim();
      } else if (split.length > 1) {
        return (split.pop() ?? "").trim();
      } else {
        return name.trim();
      }
    } else if (name.includes("Spell;")) {
      return nodeText.trim().split(".")[0];
    } else {
      return name.trim();
    }
  }

  #generateGear(text: string) {
    const plain = utils.stripHtml(text);
    const gearArray = plain.replace("Gear.", "").split(",").map((g) => g.trim());
    this.gear.push(...gearArray);
  }

  #generateSpecialActions(type: TDDBMonsterActionType) {
    const splitActions = this.html[type].split("<h3>Roleplaying Information</h3>");
    if (splitActions.length > 1) {
      this.characterDescription[type] = `<h3>Roleplaying Information</h3>${splitActions[1]}`;
    }

    this.html[type] = splitActions[0];
    const dom = this.#buildDom(type);

    // build out skeleton actions
    dom.querySelectorAll("p").forEach((node) => {
      const pDom = utils.htmlToDocumentFragment(node.outerHTML);
      const emphasis = pDom.querySelector("em");
      if (!emphasis) return;
      if (!DDBMonsterFeatureFactory.titleOpensParagraph(node.textContent ?? "", emphasis.textContent ?? "")) return;
      const query = DDBMonsterFeatureFactory.specialTraitTitle(emphasis);
      let name = query.textContent.trim().replace(/\./g, "");
      name = DDBMonsterFeatureFactory.splitName(name, node.textContent);
      if (name && !DDBMonsterFeatureFactory.spellListLine(name)) {
        const action = { name, options: { html: "", ddbMonster: this.ddbMonster, type, titleHTML: query.outerHTML, fullName: query.textContent } };
        this.featureBlocks[type].push(action);
      }
    });

    if (this.featureBlocks[type].length == 0) {
      dom.querySelectorAll("p").forEach((node) => {
        const pDom = utils.htmlToDocumentFragment(node.outerHTML);
        const query = pDom.querySelector("strong");
        if (!query) return;
        let name = query.textContent.trim().replace(/\./g, "");
        name = DDBMonsterFeatureFactory.splitName(name, node.textContent);
        if (name && !DDBMonsterFeatureFactory.spellListLine(name)) {
          const action = { name, options: { html: "", ddbMonster: this.ddbMonster, type, titleHTML: query.outerHTML, fullName: query.textContent } };
          this.featureBlocks[type].push(action);
        }
      });
    }

    if (this.featureBlocks[type].length == 0) {
      dom.querySelectorAll("em").forEach((node) => {
        const name = node.textContent.trim().replace(/\.$/, "").trim();
        if (name && !DDBMonsterFeatureFactory.spellListLine(name)) {
          const action = { name, options: { html: "", ddbMonster: this.ddbMonster, type, titleHTML: node.outerHTML, fullName: node.textContent } };
          this.featureBlocks[type].push(action);
        }
      });
    }

    if (this.featureBlocks[type].length == 0) {
      dom.querySelectorAll("strong").forEach((node) => {
        const name = node.textContent.trim().replace(/\.$/, "").trim();
        if (name && !DDBMonsterFeatureFactory.spellListLine(name)) {
          const action = { name, options: { html: "", ddbMonster: this.ddbMonster, type, titleHTML: node.outerHTML, fullName: node.textContent } };
          this.featureBlocks[type].push(action);
        }
      });
    }

    if (this.featureBlocks[type].length == 0) {
      const action = { name: "Special Traits", options: { html: "", ddbMonster: this.ddbMonster, type } };
      this.featureBlocks[type].push(action);
    }

    if (this.featureBlocks[type].length === 0) return;

    let action = this.featureBlocks[type][0];

    dom.childNodes.forEach((node) => {
      const nodeText = node.textContent ?? "";
      const nodeName = nodeText.split(".")[0].trim();
      let switchAction = this.featureBlocks[type].find((act) => nodeName === act.name);
      action.name = action.name.replace(/; Recharges? after a (?:Short or Long|Long|Short) Rest/i, "");
      if (!switchAction) {
        switchAction = this.featureBlocks[type].find((act) =>
          act.options.fullName !== undefined
          && nodeText.startsWith(act.options.fullName));
      }
      let startFlag = false;
      if (switchAction) {
        action = switchAction;
        if (action.options.html === "") {
          startFlag = true;
        }
      }

      if ("outerHTML" in node && node.outerHTML) {
        let outerHTML = node.outerHTML as string;
        if (switchAction && startFlag) {
          if (action.options.fullName) {
            outerHTML = outerHTML.replace(action.options.fullName, "");
          } else {
            outerHTML = outerHTML.replace(nodeName, "");
          }
        }
        const titleDom = utils.htmlToDocumentFragment(outerHTML);
        if (titleDom.textContent.startsWith(". ")) outerHTML = outerHTML.replace(". ", "");
        if (titleDom.textContent.startsWith(" .")) outerHTML = outerHTML.replace(" .", "");
        action.options.html += outerHTML;
      }

      const resistanceMatch = nodeText.match(/Legendary Resistance \((\d+)\/Day/i);
      if (resistanceMatch) {
        this.resources.resistance.value = parseInt(resistanceMatch[1]);
        this.resources.resistance.max = parseInt(resistanceMatch[1]);
      }
      if (DDBMonsterFeatureFactory.hasLairBonus(nodeText)) this.resources.lair.value = true;
    });

    const gearFeatureIndex = this.featureBlocks[type].findIndex((act) => act.name === "Gear");
    if (gearFeatureIndex !== -1) {
      const gearFeatures = this.featureBlocks[type].splice(gearFeatureIndex, 1);
      this.#generateGear(gearFeatures[0].options.html);
    }

  }

  // possible regular types:
  // action, reaction, bonus, mythic
  // this.ddbMonster.source.actionsDescription
  // this.ddbMonster.source.reactionsDescription
  // this.ddbMonster.source.bonusActionsDescription
  // this.ddbMonster.source.mythicActionsDescription

  /**
   * Finish the parsed legendary copies (see finishLegendaryCopy), once every block is parsed so a
   * later block's item sharing an action's identifier is seen. Copies of one action don't count
   * against each other: they all spend that action's uses.
   */
  finishLegendaryCopies() {
    const copies = new Set(this.#legendaryCopies.map(({ copy }) => copy));
    const features = Object.values(this.features).flat().filter((feature) => !copies.has(feature));
    for (const { copy, original, optionHtml } of this.#legendaryCopies) {
      const identifierShared = features.some((feature) =>
        feature !== original
        && feature.data?.type === original.data.type
        && feature.data?.system?.identifier === original.data.system.identifier);
      DDBMonsterFeatureFactory.finishLegendaryCopy(copy.data, original.data, optionHtml, { identifierShared });
    }
    this.#legendaryCopies = [];
  }

  /**
   * The lead of a 2014 action whose options DDB prints as actions of their own: "Breath Weapons
   * (Recharge 5-6). The dragon uses one of the following breath weapons.", "Roar (3/Day). ... the
   * effect is different, as detailed below.", "Songs of the Old Ways (Recharge 5-6). The chosen
   * sings one of the following songs:", "Sorcery Points. The sporeslinger has 7 sorcery points.
   * ... It can spend its sorcery points on the following options:". The offer must close the
   * paragraph (or say "as detailed below"): "remove one of the following conditions from it:
   * blinded, deafened ..." lists its choices in place. Returns the words the options are named with
   * ("breath", "roar"), whether the lead ends on a colon, which introduces a list of whatever names
   * follow, and for a pool of points spent on the options, the points' name ("sorcery point").
   */
  static optionLead(name: string, text: string): { keywords: string[]; listed: boolean; pool: string | null } | null {
    const plain = text.replace(/\s+/g, " ").trim();
    const sentences = plain.split(/(?<=[.:!?])\s+/);
    const last = sentences[sentences.length - 1] ?? "";
    const offersHere = (/\b(?:one of the following|spend\b[^.:]*\b(?:on|in) the following)\b[^.:]*[.:]$/i).test(last);
    if (!offersHere && !(/\bas detailed below\b/i).test(plain)) return null;
    const words = `${name.replace(/\(.*$/, "")} ${(/\bone of the following ([\w' -]+)/i).exec(last)?.[1] ?? ""}`
      .toLowerCase()
      .split(/[^a-z]+/)
      .filter((word) => word.length > 3 && !["following", "effects", "options", "these", "with"].includes(word))
      .map((word) => word.replace(/s$/, ""));
    // "has 7 sorcery points ... spend these points", "spend its sorcery points on the following",
    // "spend 1 or more sorcery points as a bonus action to gain one of the following benefits"
    const spends = (/\bspend\b[^.:]*\bthe following\b/i).test(last);
    const pool = spends
      ? ((/\bhas \d+ ([a-z][\w'-]*(?: [a-z][\w'-]*)?) points?\b/i).exec(plain)?.[1]
        ?? (/\bspend (?:its|their|his|her) ([a-z][\w'-]*(?: [a-z][\w'-]*)?) points?\b/i).exec(last)?.[1] ?? null)
      : null;
    return { keywords: Array.from(new Set(words)), listed: last.endsWith(":"), pool: pool ? `${pool.toLowerCase()} point` : null };
  }

  /**
   * The monster spending its own pool: "it can spend 2 sorcery points", "the kobold can spend 1
   * sorcery point", "Xandala can spend 3", "she can spend a number of sorcery points equal to the
   * spell's level". A target, creature or ally spending is not the monster ("the affected target
   * can spend", "When an ally is attacked, it can spend"). Returns the cost the first such clause
   * names ("a number of" is one) and whether it scales with the spell's level.
   */
  static poolCost(pool: string, source: string): { amount: string; byLevel: boolean } | null {
    const text = source.replace(/’/g, "'");
    // case-sensitive so a capitalised word can be a name; the pool's own letters match either case
    const points = pool.replace(/[a-z]/g, (letter) => `[${letter}${letter.toUpperCase()}]`);
    const notOther = "(?![Tt]argets?\\b|[Cc]reatures?\\b|[Aa]ll(?:y|ies)\\b)";
    const name = "(?!(?:The|It|He|She|They|Each|Any|An?|One|Targets?|Creatures?|All(?:y|ies))\\b)[A-Z][\\w'-]*";
    const spender = `(?<pronoun>\\b(?:[Ii]t|[Hh]e|[Ss]he|[Tt]hey))|\\b[Tt]he (?:${notOther}[\\w'-]+ ){0,3}${notOther}[\\w'-]+|\\b${name}`;
    const regex = new RegExp(`(?:${spender}) can spend (?<cost>\\d+|a number of) ${points}s?\\b(?<level> equal to the spell's level)?`, "g");
    for (const match of text.matchAll(regex)) {
      const opened = text.slice(text.lastIndexOf(". ", match.index) + 1, match.index);
      // the spender opens its clause: "Each creature within 30 feet of the mage can spend" and "Each
      // ally the sorcerer can see can spend" are those creatures'
      if (!(/(?:^|[,;:])\s*(?:(?:and|then|so) )?$/i).test(opened)) continue;
      if (match.groups?.pronoun) {
        // "When an ally is attacked, it can spend" is the ally's; "When the mage casts a spell at one
        // creature, it can spend" is the mage's
        if ((/^\s*(?:When|If|Whenever) (?:an?|the|each|one|another) (?:ally|allies|target|creature)\b[^,]*,\s*$/i).test(opened)) continue;
      }
      const cost = match.groups?.cost ?? "1";
      return { amount: (/^\d+$/).test(cost) ? cost : "1", byLevel: !!match.groups?.level };
    }
    return null;
  }

  /** Headings that are always actions of their own, never one of a lead's options. */
  static NOT_AN_OPTION = /^(?:Multiattack|Spellcasting|Innate Spellcasting|Change Shape|Frightful Presence|Legendary Resistance)\b/i;

  /**
   * Whether a feature after a lead is one of its options: named with the lead's words ("Fire
   * Breath" after "Breath Weapons"), or, after a lead ending on a colon, any heading that is not an
   * action in its own right (an attack, something with its own uses, Spellcasting, Change Shape).
   * An option of a pool of points must spend them ("it can spend 2 sorcery points").
   */
  static isLeadOption(feature: { name: string; data?: I5eWeaponItem | I5eFeatItem | null }, lead: { keywords: string[]; listed: boolean; pool?: string | null }): boolean {
    const name = feature.name ?? "";
    if (DDBMonsterFeatureFactory.NOT_AN_OPTION.test(name)) return false;
    // a pool's option says the monster spends the pool ("it can spend 2 sorcery points", not "the
    // target can spend"), and may have a limit of its own as well
    if (lead.pool) {
      const text = utils.stripHtml(feature.data?.system?.description?.value ?? "").replace(/’/g, "'");
      return DDBMonsterFeatureFactory.poolCost(lead.pool, text) !== null;
    }
    if (feature.data?.system?.uses?.max) return false;
    const named = lead.keywords.some((word) => new RegExp(`\\b${word}s?\\b`, "i").test(name));
    if (named) return true;
    if (!lead.listed) return false;
    return !Object.values(feature.data?.system?.activities ?? {}).some((activity) => activity.type === "attack");
  }

  /**
   * Point a 2014 lead's separately printed options at its uses: each option spends one of the
   * lead's uses through a `type:identifier` target (dnd5e re-links it to the item, as for a
   * legendary copy), the lead itself spends nothing so a use is not counted twice, and an option
   * with no area of its own takes the lead's ("Each creature within 500 feet of the sphinx ...
   * must make a saving throw", the hollyphant's 30-foot cone). Both apply to the activity that
   * starts the option, never to a follow-up roll. An option of a pool of points (`pool`, "sorcery
   * point") spends as many as it names.
   */
  static linkLeadOptions(lead: I5eWeaponItem | I5eFeatItem, options: (I5eWeaponItem | I5eFeatItem)[], pool: string | null = null): void {
    const identifier = lead.system.identifier;
    if (!identifier) return;
    const target = `${lead.type}:${identifier}`;
    const leadActivities = Object.values(lead.system.activities ?? {});
    const leadTarget = leadActivities.find((activity) => activity.target?.template?.type)?.target ?? null;
    const leadRange = leadActivities.find((activity) => activity.target?.template?.type)?.range ?? null;
    // options with nothing to use are spent from the lead itself
    const optionsAct = options.some((option) => Object.keys(option.system.activities ?? {}).length > 0);
    if (!optionsAct) return;
    for (const activity of leadActivities) {
      if (!activity.consumption?.targets) continue;
      activity.consumption.targets = activity.consumption.targets.filter((consumption) => !(consumption.type === "itemUses" && !consumption.target));
    }
    // a pool spent "as a bonus action" makes each option that bonus action, its "When ..." kept; read
    // from the sentence that spends it, not another action the lead describes
    const spendSentence = utils.stripHtml(lead.system.description?.value ?? "").split(/(?<=[.!?:])\s+/)
      .find((sentence) => (/\bspend\b[^.]*\bthe following\b/i).test(sentence)) ?? "";
    const spentAs = pool ? (/\bas an? (bonus action|reaction|action)\b/i).exec(spendSentence)?.[1]?.toLowerCase() : undefined;
    const optionActivation = spentAs === "bonus action" ? "bonus" : spentAs;
    for (const option of options) {
      // only the roll that starts the option spends a use or takes the area, the parser's first
      // activity: the save a hit calls for, a repeat save at the end of a turn or ongoing damage
      // follows from it. One with a special activation is passed over for a later one with its own,
      // but never for a follow-up (a roll at the start or end of a turn, or the check that ends it):
      // a trait's options all start special. An attack comes first and starts it whatever its
      // activation, as do its other modes ("Attack against Object", a conditional attack).
      const activities = Object.values(option.system.activities ?? {});
      const followUp = (entry: I5eActivity) => ["turnStart", "turnEnd"].includes(entry.activation?.type ?? "") || entry.type === "check";
      const first = activities[0]?.type === "attack"
        ? activities[0]
        : activities.find((entry) => entry.activation?.type !== "special" && !followUp(entry)) ?? activities[0];
      const starts = first?.type === "attack"
        ? activities.filter((entry) => entry === first || (entry.type === "attack" && entry.activation?.type === first.activation?.type))
        : [first];
      // an option that says what it costs from the pool ("it can spend 2 sorcery points") spends that
      // many; "a number of sorcery points equal to the spell's level" is one, scaled up to a 9th-level
      // spell as cast
      const optionText = utils.stripHtml(option.system.description?.value ?? "");
      const cost = pool ? DDBMonsterFeatureFactory.poolCost(pool, optionText) : null;
      const amount = cost?.amount ?? "1";
      const byLevel = !!cost?.byLevel;
      // a pool's option limited on its own ("Quicken (1/Day)") spends its own use as well
      const ownLimit = !!pool && !!option.system.uses?.max;
      for (const activity of starts) {
        if (!activity?.consumption) continue;
        const targets = (activity.consumption.targets ?? []).filter((consumption) => ownLimit || !(consumption.type === "itemUses" && !consumption.target));
        activity.consumption.targets = [
          ...targets,
          { type: "itemUses", target, value: amount, scaling: byLevel ? { mode: "amount", formula: "1" } : { mode: "", formula: "" } },
        ];
        if (byLevel) activity.consumption.scaling = { allowed: true, max: "9" };
        if (optionActivation && activity.activation?.type === "special") activity.activation.type = optionActivation as TActivationCost;
        if (leadTarget && !activity.target?.template?.type) {
          activity.target = foundry.utils.mergeObject(activity.target ?? {}, {
            template: foundry.utils.deepClone(leadTarget.template),
            affects: { ...foundry.utils.deepClone(leadTarget.affects ?? {}), type: activity.target?.affects?.type || leadTarget.affects?.type || "creature" },
          });
          if (leadRange && !activity.range?.units) activity.range = foundry.utils.deepClone(leadRange);
        }
      }
    }
  }

  /**
   * Find the 2014 leads whose options DDB prints as separate actions (see optionLead) and link
   * them (see linkLeadOptions). Options are the run of features straight after the lead; a single
   * follower is not a menu. A lead whose type and identifier another item shares is left alone.
   */
  finishLeadOptions() {
    const all = Object.values(this.features).flat();
    for (const type of ["action", "bonus", "reaction", "special"] as TDDBMonsterActionType[]) {
      const features = this.features[type] ?? [];
      for (let i = 0; i < features.length; i++) {
        const lead = features[i];
        if (!lead.data?.system?.uses?.max) continue;
        const activities = Object.values(lead.data.system.activities ?? {});
        if (activities.some((activity) => activity.type !== "utility")) continue;
        const leadText = DDBMonsterFeatureFactory.optionLead(lead.name, utils.stripHtml(lead.html ?? "").trim());
        if (!leadText) continue;
        const options: DDBMonsterFeature[] = [];
        for (let j = i + 1; j < features.length && DDBMonsterFeatureFactory.isLeadOption(features[j], leadText); j++) {
          options.push(features[j]);
        }
        if (options.length < 2) continue;
        const shared = all.some((feature) => feature !== lead
          && feature.data?.type === lead.data.type
          && feature.data?.system?.identifier === lead.data.system.identifier);
        if (shared) continue;
        DDBMonsterFeatureFactory.linkLeadOptions(lead.data, options.map((option) => option.data).filter((data) => !!data), leadText.pool);
        i += options.length;
      }
    }
  }

  async generateActions(html: string, type: TDDBMonsterActionType = "action") {
    if (!html || html.trim() == "") return;

    this.html[type] = DDBMonsterFeatureFactory.replaceRollable(utils.replaceHtmlSpaces(`${html}`))
      .replace(/<\/strong> <strong>/g, "")
      .replace(/<\/strong><strong>/g, "")
      .replace(/<strong> \.<\/strong>/g, ".")
      .replace(/<strong>\.<\/strong>/g, ".")
      .replace(/<em> \.<\/em>/g, ".")
      .replace(/<em>\.<\/em>/g, ".")
      .replace(/&shy;/g, "");
    this.html[type] = DDBMonsterFeatureFactory.normalizeHeadingMarkup(this.html[type]);

    switch (type) {
      case "action":
      case "bonus":
      case "mythic":
      case "reaction":
        this.#generateActionActions(type);
        break;
      case "lair":
        this.#generateLairActions(type);
        break;
      case "legendary":
        this.#generateLegendaryActions(type);
        break;
      case "special":
        this.#generateSpecialActions(type);
        break;
      case "villain":
        this.#generateVillainActions(type);
        break;
      default:
        logger.error(`Unknown action parsing type ${type}`, { DDBFeatureFactory: this });
        throw new Error(`Unknown action parsing type ${type}`);
    }

    // some features are duplicated and we parse these first
    for (const feature of this.features[type]) {
      // console.warn({ deep: deepClone(feature), this: this, feature });
      await feature.loadEnricher();
      await feature.parse();
    }

    // parse remaining feature blocks
    for (const feature of this.featureBlocks[type].filter((feature) => !feature.options.actionCopy)) {
      logger.debug(`Generating Feature ${feature.name} for ${this.ddbMonster.name}`, { feature });
      feature.options["hideDescription"] = this.hideDescription ?? undefined;
      feature.options["updateExisting"] = this.updateExisting ?? undefined;
      const ddbFeature = new DDBMonsterFeature(feature.name, feature.options);
      await ddbFeature.loadEnricher();
      await ddbFeature.parse();
      this.features[type].push(ddbFeature);
    }
  }

}

