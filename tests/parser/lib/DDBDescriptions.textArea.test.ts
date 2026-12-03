import { DDBDescriptions } from "../../../src/parser/lib/_module";

describe("DDBDescriptions.textArea", () => {
  const area = (text: string, options = {}) => DDBDescriptions.textArea(text, options);

  it("reads the shape word after the size, without case", () => {
    expect(area("The grenade explodes in a 20-foot-radius Sphere.")).toMatchObject({ type: "sphere", size: "20" });
    expect(area("a wave of unholy light in a 60-foot Cone.")).toMatchObject({ type: "cone", size: "60" });
    expect(area("rejuvenate nonmagical plants in a 5-foot Cube you can see")).toMatchObject({ type: "cube", size: "5" });
    expect(area("blowing things skyward in a 20-foot-radius, 60-foot-high Cylinder centered on a point"))
      .toMatchObject({ type: "cylinder", size: "20", height: "60" });
    expect(area("fire erupts in a 30-foot-radius circle")).toMatchObject({ type: "circle", size: "30" });
    expect(area("pollen in a 30-foot Emanation originating from you")).toMatchObject({ type: "radius", size: "30" });
    expect(area("each creature in a 10-foot radius")).toMatchObject({ type: "radius", size: "10" });
  });

  it("keeps shed light and following areas as emanations, and an object named after the size as no shape", () => {
    expect(area("you can make the ring shed light in a 60-foot radius sphere")).toMatchObject({ type: "radius" });
    expect(area("repelled from the statue in a 30-foot-radius sphere that remains centered on it")).toMatchObject({ type: "radius" });
    expect(area("spellcasters within 10 feet of the sphere can participate")).toMatchObject({ type: "radius", sizeWord: "of the" });
  });

  it("reports a range around the user, which an area-only read skips", () => {
    expect(area("Each creature within 30 feet of you")).toMatchObject({ sizeWord: "of you", size: "30" });
    const text = "Choose a point within 30 feet of yourself; plants sprout in a 10-foot Cube there.";
    expect(area(text, { areaOnly: true })).toMatchObject({ type: "cube", size: "10" });
  });

  it("skips a target's own range when asked", () => {
    expect(area("one creature within 30 feet of you", { ignoreTargetRanges: true })).toBeNull();
    expect(area("one creature within 30 feet of you")).toMatchObject({ sizeWord: "of you" });
  });
});
