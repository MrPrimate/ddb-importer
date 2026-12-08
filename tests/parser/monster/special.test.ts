// @vitest-environment jsdom
import { specialCases } from "../../../src/parser/monster/special";

function attack(name: string, type = "weapon", classification = "weapon") {
  return {
    name,
    type,
    flags: {},
    system: {
      properties: [] as string[],
      description: { value: `<p>${name}. Hit: 5 (1d6 + 2) damage.</p>` },
      activities: { act: { type: "attack", attack: { type: { value: "melee", classification } } } },
    },
  };
}

function trait(name: string, text: string) {
  return { name, type: "feat", flags: {}, system: { properties: [] as string[], description: { value: `<p>${text}</p>` }, activities: {} } };
}

function run(items: any[]) {
  return specialCases({ name: "Test Warden", items } as any).items as any[];
}

const magical = (item: any) => item.system.properties.includes("mgc");

describe("specialCases magical attack traits", () => {
  it("marks every weapon attack for a weapon attacks trait", () => {
    const [claw, ray, aura] = run([
      attack("Claw"),
      attack("Ember Ray", "feat", "spell"),
      trait("Glowing Weapons", "The warden's weapon attacks are magical."),
    ]);
    expect(magical(claw)).toBe(true);
    expect(claw.flags.midiProperties.magicdam).toBe(true);
    expect(magical(ray)).toBe(false);
    expect(magical(aura)).toBe(false);
  });

  it("marks only the named attack", () => {
    const [slam, bite] = run([attack("Slam"), attack("Bite"), trait("Stone Fists", "Its Slam attacks are magical.")]);
    expect(magical(slam)).toBe(true);
    expect(magical(bite)).toBe(false);
  });

  it("matches a plural name and a parenthetical", () => {
    const [knife] = run([attack("Bone Knife (Melee)"), trait("Keen", "The warden's bone knives attacks are magical.")]);
    expect(magical(knife)).toBe(true);
  });

  it("reads attacks treated as magical, and as adamantine", () => {
    const [slam, bite] = run([
      attack("Slam"),
      attack("Bite"),
      trait("Empowered Attacks", "The warden's slam attacks are treated as magical and adamantine for the purpose of bypassing resistance."),
    ]);
    expect(magical(slam)).toBe(true);
    expect(slam.system.properties).toContain("ada");
    expect(magical(bite)).toBe(false);
    expect(bite.system.properties).not.toContain("ada");
    const [claw] = run([attack("Claw"), trait("Empowered Attacks", "The warden's attacks are treated as magical.")]);
    expect(magical(claw)).toBe(true);
    expect(claw.system.properties).not.toContain("ada");
    // an attack built as a feature takes no weapon-only property
    const [featSlam] = run([attack("Slam", "feat"), trait("Empowered Attacks", "The warden's slam attacks are treated as magical and adamantine.")]);
    expect(magical(featSlam)).toBe(true);
    expect(featSlam.system.properties).not.toContain("ada");
  });

  it("keeps the Magic Weapons name fallback and ignores conditional traits", () => {
    expect(magical(run([attack("Claw"), trait("Magic Weapons", "Its weapons glow.")])[0])).toBe(true);
    expect(magical(run([attack("Claw"), trait("Ember Count", "While its ember count is 3, the warden's weapon attacks are magical.")])[0])).toBe(false);
  });
});
