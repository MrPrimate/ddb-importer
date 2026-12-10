// @vitest-environment jsdom
vi.mock("../../../src/parser/monster/features/DDBMonsterFeature", () => ({
  default: class DDBMonsterFeature {},
}));

import DDBMonsterFeatureFactory from "../../../src/parser/monster/features/DDBMonsterFeatureFactory";

function emphasis(html: string): Element {
  const holder = document.createElement("div");
  holder.innerHTML = html;
  const node = holder.querySelector("em");
  if (!node) throw new Error("no emphasis in fixture");
  return node;
}

describe("DDBMonsterFeatureFactory.specialTraitTitle", () => {
  it("takes the strong title when the emphasis also wraps a 2024 save label", () => {
    const node = emphasis("<p><em><strong>Test Aura.</strong> Wisdom Saving Throw:</em> DC 20, any enemy.</p>");
    expect(DDBMonsterFeatureFactory.specialTraitTitle(node).textContent).toBe("Test Aura.");
  });

  it("keeps the whole emphasis for an ordinary title, recharge text included", () => {
    const plain = emphasis("<p><em><strong>Test Trait.</strong></em> The thing does a thing.</p>");
    expect(DDBMonsterFeatureFactory.specialTraitTitle(plain)).toBe(plain);
    const recharge = emphasis("<p><em><strong>Test Burst</strong> (Recharge 5-6).</em> Boom.</p>");
    expect(DDBMonsterFeatureFactory.specialTraitTitle(recharge)).toBe(recharge);
  });

  it("falls back to the emphasis when a save label has no strong title inside it", () => {
    const node = emphasis("<p><em>Wisdom Saving Throw:</em> DC 12.</p>");
    expect(DDBMonsterFeatureFactory.specialTraitTitle(node)).toBe(node);
  });
});

describe("DDBMonsterFeatureFactory.titleOpensParagraph", () => {
  it("takes italics that open the paragraph as a title", () => {
    expect(DDBMonsterFeatureFactory.titleOpensParagraph(" Test Trait. The thing does a thing.", "Test Trait.")).toBe(true);
  });

  it("does not take a book or spell name later in the paragraph", () => {
    expect(DDBMonsterFeatureFactory.titleOpensParagraph("1/day each: test bolt* * Spell from Test Compendium", "Test Compendium")).toBe(false);
  });
});

describe("DDBMonsterFeatureFactory.normalizeHeadingMarkup", () => {
  it("moves a first letter printed outside the italics into the heading", () => {
    expect(DDBMonsterFeatureFactory.normalizeHeadingMarkup("<p><strong>T<em>est Ray.</em></strong> Ranged Spell Attack.</p>"))
      .toBe("<p><strong><em>Test Ray.</em></strong> Ranged Spell Attack.</p>");
  });

  it("starts a paragraph at a heading after a blank line", () => {
    expect(DDBMonsterFeatureFactory.normalizeHeadingMarkup("<p><em><strong>Test Trait.</strong></em> Text.<br /><br /><em><strong>Test Pool.</strong></em> More.</p>"))
      .toBe("<p><em><strong>Test Trait.</strong></em> Text.</p><p><em><strong>Test Pool.</strong></em> More.</p>");
  });

  it("starts a paragraph at a bold italic heading in either nesting", () => {
    expect(DDBMonsterFeatureFactory.normalizeHeadingMarkup("<p><strong><em>Test Trait.</em></strong> Text.<br><br><strong><em>Test Pool.</em></strong> More.</p>"))
      .toBe("<p><strong><em>Test Trait.</em></strong> Text.</p><p><strong><em>Test Pool.</em></strong> More.</p>");
  });

  it("leaves a heading after a single line break alone", () => {
    const html = "<p><em><strong>Test Trait.</strong></em> Text.<br /><em><strong>Test Pool.</strong></em> More.</p>";
    expect(DDBMonsterFeatureFactory.normalizeHeadingMarkup(html)).toBe(html);
  });

  it("leaves a single line break and other bold text alone", () => {
    const html = "<p><em><strong>Test Trait.</strong></em> Text.<br /><strong>1:</strong> an option.</p>";
    expect(DDBMonsterFeatureFactory.normalizeHeadingMarkup(html)).toBe(html);
  });
});
