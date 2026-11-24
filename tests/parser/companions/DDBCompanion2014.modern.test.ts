// @vitest-environment jsdom
import DDBCompanion2014 from "../../../src/parser/companions/DDBCompanion2014";
import DDBCompanionFactory from "../../../src/parser/companions/DDBCompanionFactory";

// jsdom does not implement innerText; the legacy parser reads rendered block text.
beforeAll(() => {
  Object.defineProperty(HTMLElement.prototype, "innerText", {
    configurable: true,
    get() {
      return this.textContent;
    },
  });
});

afterAll(() => {
  delete (HTMLElement.prototype as any).innerText;
});

// An invented creature in DDB's newer `monster--` stat block markup.
const MODERN_HTML = `<p>You call up a wisp.</p>
<div class="monster--stat-block">
<h5 id="GloomWisp">Gloom Wisp</h5>
<p>Tiny Fey, Neutral</p>
<p><strong>Armor Class</strong> 12 + the level of the spell (natural armor)</p>
<p><strong>Hit Points</strong> 25 + 5 for each spell level above 3rd</p>
<p><strong>Speed</strong> 0 ft., fly 40 ft. (hover)</p>
<div class="monster--stats">
<p>STR</p><p>4 (−3)</p><p>DEX</p><p>18 (+4)</p><p>CON</p><p>12 (+1)</p>
<p>INT</p><p>10 (+0)</p><p>WIS</p><p>14 (+2)</p><p>CHA</p><p>8 (−1)</p>
</div>
<p><strong>Damage Immunities</strong> cold</p>
<p><strong>Senses</strong> darkvision 60 ft., passive Perception 12</p>
<p class="monster--data-last"><strong>Challenge</strong> &mdash; <strong>Proficiency Bonus</strong> equals your bonus</p>
<p><em><strong>Flicker.</strong></em> The wisp sheds dim light.</p>
<p class="monster--action-header">Actions</p>
<p><em><strong>Chill Touch.</strong></em> <em>Melee Weapon Attack:</em> your spell attack modifier to hit, reach 5 ft., one target. <em>Hit:</em> 1d6 + the spell's level cold damage.</p>
</div>`;

function parseDoc(html: string) {
  return new DOMParser().parseFromString(html.replaceAll("\n", ""), "text/html");
}

describe("DDBCompanion2014 with the monster-- stat block markup", () => {
  it("is found and named by the factory as a 2014 stat block", () => {
    const blocks = DDBCompanionFactory.findStatBlocks(parseDoc(MODERN_HTML), true);
    expect(blocks).toHaveLength(1);
    expect(DDBCompanionFactory.blockName(blocks[0], true)).toBe("Gloom Wisp");
  });

  it("converts a copy to the classic markup, leaving the description alone", () => {
    const doc = parseDoc(MODERN_HTML);
    const block = DDBCompanionFactory.findStatBlocks(doc, true)[0];
    const before = block.outerHTML;
    const classic = DDBCompanion2014.classicStatBlock(block);

    expect(block.outerHTML).toBe(before);
    expect(classic.querySelector("p.Stat-Block-Styles_Stat-Block-Title")?.textContent).toBe("Gloom Wisp");
    expect(classic.querySelector("p.Stat-Block-Styles_Stat-Block-Metadata")?.textContent).toBe("Tiny Fey, Neutral");
    expect(classic.querySelectorAll("p.Stat-Block-Styles_Stat-Block-Data")).toHaveLength(5);
    expect(classic.querySelector("p.Stat-Block-Styles_Stat-Block-Data-Last")?.textContent).toContain("equals your bonus");
    const scores = Array.from(classic.querySelectorAll("div.stat-block-ability-scores-stat")).map((stat) => [
      stat.querySelector("div.stat-block-ability-scores-heading")?.textContent,
      stat.querySelector("span.stat-block-ability-scores-score")?.textContent,
    ]);
    expect(scores).toEqual([["STR", "4"], ["DEX", "18"], ["CON", "12"], ["INT", "10"], ["WIS", "14"], ["CHA", "8"]]);
    // the features still follow the Challenge line, in order
    expect(classic.querySelector("p.Stat-Block-Styles_Stat-Block-Data-Last")?.nextElementSibling?.textContent).toContain("Flicker.");
  });

  it("reads the block's AC and HP scaling like a classic block", () => {
    const block = DDBCompanionFactory.findStatBlocks(parseDoc(MODERN_HTML), true)[0];
    const companion = new DDBCompanion2014(block, { name: "Gloom Wisp", rules: "2014" });
    companion.npc = { system: { attributes: { ac: {}, hp: {} } } } as any;

    companion._handleAc(companion.getBlockData("Armor Class")!);
    companion._handleHitPoints(companion.getBlockData("Hit Points")!);
    expect(companion.npc.system.attributes?.ac).toMatchObject({ flat: 12, calcs: ["natural"] });
    expect(companion.summons.bonuses.ac).toBe("@item.level");
    expect(companion.npc.system.attributes?.hp).toMatchObject({ max: 25, value: 25 });
    expect(companion.summons.bonuses.hp).toBe("5 * (@item.level - 3)");
    expect(companion.getBlockData("Damage Immunities")).toBe("cold");
  });

  it("falls back to the Challenge line when the block has no monster--data-last", () => {
    const html = MODERN_HTML.replace(" class=\"monster--data-last\"", "");
    const block = DDBCompanionFactory.findStatBlocks(parseDoc(html), true)[0];
    const classic = DDBCompanion2014.classicStatBlock(block);
    const dataLast = classic.querySelector("p.Stat-Block-Styles_Stat-Block-Data-Last");
    expect(dataLast?.textContent).toContain("equals your bonus");
    expect(dataLast?.nextElementSibling?.textContent).toContain("Flicker.");
    expect(classic.querySelectorAll("p.Stat-Block-Styles_Stat-Block-Data")).toHaveLength(5);
  });

  it("returns a classic block unchanged", () => {
    const doc = parseDoc(`<div class="stat-block-background"><p class="Stat-Block-Styles_Stat-Block-Title">Old Wisp</p></div>`);
    const block = DDBCompanionFactory.findStatBlocks(doc, true)[0];
    expect(DDBCompanion2014.classicStatBlock(block)).toBe(block);
    expect(DDBCompanionFactory.blockName(block, true)).toBe("Old Wisp");
  });
});
