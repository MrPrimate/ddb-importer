// @vitest-environment jsdom
vi.mock("../../../src/parser/monster/features/DDBMonsterFeature", () => ({
  default: class DDBMonsterFeature {},
}));

import DDBMonsterFeatureFactory from "../../../src/parser/monster/features/DDBMonsterFeatureFactory";


describe("DDBMonsterFeatureFactory.legendaryHeadingCost", () => {
  const strong = (html: string) => {
    const template = document.createElement("template");
    template.innerHTML = html;
    return template.content.querySelector("strong") as Element;
  };

  it("reads a cost printed after the heading, inside or outside its period", () => {
    expect(DDBMonsterFeatureFactory.legendaryHeadingCost(strong("<p><strong>Gloom Touch.</strong> (Costs 2 Actions) The shade touches.</p>"))).toBe("(Costs 2 Actions)");
    expect(DDBMonsterFeatureFactory.legendaryHeadingCost(strong("<p><em><strong>Gloom Drain</strong></em> (Cost 3 Actions). The shade drains.</p>"))).toBe("(Cost 3 Actions)");
  });

  it("ignores a heading with no cost after it", () => {
    expect(DDBMonsterFeatureFactory.legendaryHeadingCost(strong("<p><strong>Gloom Touch.</strong> The shade touches (Costs 2 Actions).</p>"))).toBeNull();
  });
});
