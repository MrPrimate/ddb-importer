import WildShape from "../../../src/effects/enhancers/ClassFeatures/Druid/Wildshape";

/**
 * The Wild Shape hook picks a circle's extra effects by the druid subclass identifier, which has
 * taken several forms: the short pre-6.1 form, the 2024 form dnd5e 6.1 writes, and the whole-name
 * 2014 forms (Tasha's puts the order last).
 */
describe("WildShape.circleName", () => {
  const circle = (identifier: unknown) => WildShape.circleName({ classes: { druid: { subclass: { identifier } } } });

  it("reads every form of a circle's identifier as the circle alone", () => {
    expect(circle("blighted")).toBe("blighted");
    expect(circle("circle-blighted")).toBe("blighted");
    expect(circle("circle-of-the-blighted")).toBe("blighted");
    expect(circle("circle-moon")).toBe("moon");
    expect(circle("circle-of-the-moon")).toBe("moon");
    expect(circle("circle-of-mutation")).toBe("mutation");
    expect(circle("spores-circle")).toBe("spores");
  });

  it("has no circle without a druid subclass identifier", () => {
    expect(circle(undefined)).toBeUndefined();
    expect(WildShape.circleName({ classes: {} })).toBeUndefined();
  });
});
