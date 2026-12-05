/**
 * Reading the spells a magic item casts from its description (ItemDescriptionSpells), for items
 * DDB ships without their spells. Item text here is SRD 5.1 or written for the test.
 */
import ItemDescriptionSpells from "../../../src/parser/item/ItemDescriptionSpells";

const SPELLS = [
  "Animal Friendship", "Bless", "Burning Hands", "Charm Person", "Circle of Death", "Color Spray", "Command", "Comprehend Languages",
  "Cure Wounds", "Dancing Lights", "Darkness", "Daylight", "Detect Magic", "Detect Thoughts", "Divination", "Dominate Monster",
  "Enlarge/Reduce", "Fear", "Fireball", "Fly", "Fog Cloud", "Gate", "Guidance", "Haste", "Hold Monster", "Levitate",
  "Hold Person", "Invisibility", "Lesser Restoration", "Light", "Locate Object", "Magic Missile", "Message",
  "Mirror Image", "Moonbeam", "Prismatic Spray", "Protection from Evil and Good", "Ray of Frost", "Resistance", "Sending",
  "Shatter", "Shield", "Sleet Storm", "Speak with Animals", "Suggestion", "Telepathy", "Tongues", "Wall of Fire",
];

function parse(html: string, itemName = "Test Item") {
  return ItemDescriptionSpells.parse(html, { spellNames: SPELLS, itemName });
}

function summary(html: string, itemName = "Test Item") {
  return parse(html, itemName).map((spell) => ({
    name: spell.name,
    charges: spell.charges,
    maxCharges: spell.maxCharges,
    dc: spell.dc,
    castAtLevel: spell.castAtLevel,
  }));
}

describe("ItemDescriptionSpells.parse", () => {
  it("reads an inline list of bold lowercase spells with their own costs (Staff of Fire)", () => {
    const html = "<p>You have resistance to fire damage while you hold this staff.</p><p>The staff has 10 charges. While holding it, you can use an action to expend 1 or more of its charges to cast one of the following spells from it, using your spell save DC: <strong></strong><strong>burning hands</strong> (1 charge), <strong></strong><strong>fireball</strong> (3 charges), or <strong></strong><strong>wall of fire</strong> (4 charges).</p>";
    expect(summary(html)).toEqual([
      { name: "Burning Hands", charges: 1, maxCharges: null, dc: null, castAtLevel: null },
      { name: "Fireball", charges: 3, maxCharges: null, dc: null, castAtLevel: null },
      { name: "Wall of Fire", charges: 4, maxCharges: null, dc: null, castAtLevel: null },
    ]);
  });

  it("gives every list entry the DC of the lead-in, even in plain lowercase (Wand of Binding)", () => {
    const html = "<p><strong>Spells.</strong> While holding the wand, you can use an action to expend some of its charges to cast one of the following spells (save DC 17): hold monster (5 charges) or hold person (2 charges).</p>";
    expect(summary(html)).toEqual([
      { name: "Hold Monster", charges: 5, maxCharges: null, dc: 17, castAtLevel: null },
      { name: "Hold Person", charges: 2, maxCharges: null, dc: 17, castAtLevel: null },
    ]);
  });

  it("reads a bulleted list after the lead-in (Ring of Animal Influence)", () => {
    const html = "<p>This ring has 3 charges. While wearing the ring, you can use an action to expend 1 of its charges to cast one of the following spells:</p><ul><li><strong>Animal friendship</strong> (save DC 13)</li><li><strong>Fear</strong> (save DC 13), targeting only beasts that have an Intelligence of 3 or lower</li><li><strong>Speak with animals<br /><br /></strong></li></ul>";
    expect(summary(html)).toEqual([
      { name: "Animal Friendship", charges: 1, maxCharges: null, dc: 13, castAtLevel: null },
      { name: "Fear", charges: 1, maxCharges: null, dc: 13, castAtLevel: null },
      { name: "Speak with Animals", charges: 1, maxCharges: null, dc: null, castAtLevel: null },
    ]);
  });

  it("reads a table of spells and charge costs", () => {
    const html = "<p>While holding the staff, you can cast one of the spells on the following table from it. The table indicates how many charges you must expend to cast the spell.</p><table><thead><tr><th>Spell</th><th>Charge Cost</th></tr></thead><tbody><tr><td>Detect Magic</td><td>0</td></tr><tr><td>Light</td><td>0</td></tr><tr><td>Fireball</td><td>3</td></tr></tbody></table>";
    expect(summary(html)).toEqual([
      { name: "Detect Magic", charges: 0, maxCharges: null, dc: null, castAtLevel: null },
      { name: "Light", charges: 0, maxCharges: null, dc: null, castAtLevel: null },
      { name: "Fireball", charges: 3, maxCharges: null, dc: null, castAtLevel: null },
    ]);
  });

  it("does not price spells from a table column that is not a charge cost", () => {
    const html = "<p>You can cast one of the spells on the following table from the lantern (save DC 15).</p><table><thead><tr><th>Gem</th><th>Cost</th><th>Spell</th></tr></thead><tbody><tr><td>Ruby</td><td>3,000 gp</td><td>Haste</td></tr></tbody></table>";
    expect(summary(html)).toEqual([{ name: "Haste", charges: null, maxCharges: null, dc: 15, castAtLevel: null }]);
  });

  it("reads a table with Spell and charge columns that no sentence leads into", () => {
    const html = "<p>Each face of the box has a different effect.</p><table><thead><tr><th>Face</th><th>Spell</th><th>Charge Cost</th></tr></thead><tbody><tr><td>1</td><td>Shield</td><td>1</td></tr><tr><td>2</td><td>Wall of Fire</td><td>4</td></tr></tbody></table>";
    expect(summary(html)).toEqual([
      { name: "Shield", charges: 1, maxCharges: null, dc: null, castAtLevel: null },
      { name: "Wall of Fire", charges: 4, maxCharges: null, dc: null, castAtLevel: null },
    ]);
    const noCharges = "<p>Each face of the box shows a picture.</p><table><thead><tr><th>Face</th><th>Spell</th></tr></thead><tbody><tr><td>1</td><td>Shield</td></tr></tbody></table>";
    expect(summary(noCharges)).toEqual([]);
  });

  it("reads light 'equivalent to' or emanating a pair of spells", () => {
    const equivalent = "<p>While you are within 60 feet of it, you can command the orb to shed light equivalent to that of the Light or Daylight spell (your choice).</p>";
    expect(summary(equivalent).map((spell) => spell.name)).toEqual(["Light", "Daylight"]);
    const emanate = "<p>While you are within 60 feet of it, you can speak its command word and cause it to emanate the light or daylight spell.</p>";
    expect(summary(emanate).map((spell) => spell.name)).toEqual(["Light", "Daylight"]);
  });

  it("reads a cantrip the item lets you know", () => {
    const html = "<p>While you use this book as your spellbook, you know the guidance cantrip.</p>";
    expect(summary(html).map((spell) => spell.name)).toEqual(["Guidance"]);
  });

  it("reads a spell an item creates", () => {
    const html = "<p>This arrow creates a unique fog cloud spell (save DC 13) where it lands.</p>";
    expect(summary(html)).toEqual([{ name: "Fog Cloud", charges: null, maxCharges: null, dc: 13, castAtLevel: null }]);
  });

  it("takes a variable cost from 'no more than N charges' and a level from the next sentence", () => {
    const html = "<p>While holding it, you can expend no more than 3 charges to cast Magic Missile from it. For 1 charge, you cast the level 1 version of the spell.</p>";
    expect(summary(html)).toEqual([{ name: "Magic Missile", charges: 1, maxCharges: 3, dc: null, castAtLevel: null }]);
  });

  it("splits costs between spells cast in separate clauses of one sentence", () => {
    const html = "<p>You can use an action to expend 1 charge to cast fireball or 2 charges to cast wall of fire from the shield (save DC 21 for each).</p>";
    expect(summary(html, "Test Shield")).toEqual([
      { name: "Fireball", charges: 1, maxCharges: null, dc: 21, castAtLevel: null },
      { name: "Wall of Fire", charges: 2, maxCharges: null, dc: 21, castAtLevel: null },
    ]);
  });

  it("passes a cost along a list of bare names and reads 'a charge' as one", () => {
    expect(summary("<p>You can expend a charge to cast Bless, or 2 charges to cast Mirror Image, Shatter, or Fly.</p>")).toEqual([
      { name: "Bless", charges: 1, maxCharges: null, dc: null, castAtLevel: null },
      { name: "Mirror Image", charges: 2, maxCharges: null, dc: null, castAtLevel: null },
      { name: "Shatter", charges: 2, maxCharges: null, dc: null, castAtLevel: null },
      { name: "Fly", charges: 2, maxCharges: null, dc: null, castAtLevel: null },
    ]);
  });

  it("reads the free option of a two-option parenthetical", () => {
    const html = "<p>You can cast one of the following spells from it: ray of frost (no charges, or 1 charge to cast at 5th level), sleet storm (3 charges; spell save DC 15).</p>";
    expect(summary(html)).toEqual([
      { name: "Ray of Frost", charges: 0, maxCharges: null, dc: null, castAtLevel: null },
      { name: "Sleet Storm", charges: 3, maxCharges: null, dc: 15, castAtLevel: null },
    ]);
  });

  it("reads cast levels and an item-wide save DC", () => {
    const html = "<p>Spells cast from the ring have a save DC of 16.</p><p>You can cast one of the following spells from it: cure wounds (5th-level version, 3 charges), daylight (1 charge).</p>";
    expect(summary(html)).toEqual([
      { name: "Cure Wounds", charges: 3, maxCharges: null, dc: 16, castAtLevel: 5 },
      { name: "Daylight", charges: 1, maxCharges: null, dc: 16, castAtLevel: null },
    ]);
  });

  it("keeps a lowercase list of cantrips together", () => {
    expect(parse("<p>While holding it, you can cast the dancing lights, guidance, or message cantrips from it.</p>").map((spell) => spell.name))
      .toEqual(["Dancing Lights", "Guidance", "Message"]);
  });

  it("reads spell names that contain 'and', 'or' and a slash", () => {
    expect(parse("<p>You can play the instrument to cast one of the following spells: Fly, Invisibility, Protection from Evil and Good, Enlarge/Reduce.</p>").map((spell) => spell.name))
      .toEqual(["Fly", "Invisibility", "Protection from Evil and Good", "Enlarge/Reduce"]);
  });

  it("counts spell effects granted by potions and summoning items", () => {
    expect(parse("<p>When you drink this potion, you gain the effect of the haste spell for 1 minute.</p>").map((spell) => spell.name)).toEqual(["Haste"]);
    expect(parse("<p>You can use an action to break the gem, summoning a creature as if you had cast the gate spell.</p>").map((spell) => spell.name)).toEqual(["Gate"]);
    expect(parse("<p>While wearing this crown, you are always under the effects of the tongues spell.</p>").map((spell) => spell.name)).toEqual(["Tongues"]);
  });

  it("reads plain statements and an item casting for its wielder", () => {
    expect(parse("<p>On a successful check, you cast Gate.</p>").map((spell) => spell.name)).toEqual(["Gate"]);
    expect(parse("<p>The blade can cast Haste on you once per day.</p>", "The Blade").map((spell) => spell.name)).toEqual(["Haste"]);
  });

  it("ignores casts in conditions, limits and abilities you already have", () => {
    expect(parse("<p>When you cast Fireball, you can add your Charisma modifier to one damage roll.</p>")).toEqual([]);
    expect(parse("<p>You can make an extra attack whenever you cast Fireball.</p>")).toEqual([]);
    expect(parse("<p>If you can cast the Light or Dancing Lights cantrips, you are unable to cast them while wearing the cloak.</p>")).toEqual([]);
    expect(parse("<p>Once the staff has been used to cast Fireball, it can't be used to cast it again until the next dawn.</p>")).toEqual([]);
    expect(parse("<p>The card's holder can contact you as if they had cast Sending.</p>")).toEqual([]);
  });

  it("ignores spells the item casts at its bearer", () => {
    expect(parse("<p>While you are charmed by the orb, the orb casts Suggestion on you at will (save DC 18).</p>", "The Orb")).toEqual([]);
  });

  it("does not read rules terms, schools or the item's own noun as spells", () => {
    expect(parse("<p>You can use an action to make the lantern cast Bright Light in a 30-foot radius.</p>")).toEqual([]);
    expect(parse("<p>While you wear the mask, you can cast Darkness, and you have Resistance to Necrotic damage.</p>").map((spell) => spell.name)).toEqual(["Darkness"]);
    expect(parse("<p>You can cast Divination and Enchantment spells on the target as if it were in range.</p>")).toEqual([]);
    expect(parse("<p>You can expend 1 charge to cast Fireball from the Shield (save DC 15).</p>").map((spell) => spell.name)).toEqual(["Fireball"]);
  });

  it("does not read a spell word inside the item's own name", () => {
    expect(parse("<p>While holding the Rod of Command, you can cast Charm Person from it.</p>", "Rod of Command").map((spell) => spell.name))
      .toEqual(["Charm Person"]);
  });

  it("reads 'the X spell' in lowercase and keeps a lowercase 'dawn' out", () => {
    expect(summary("<p>While wearing this helm, you can use an action to cast the detect thoughts spell (save DC 13) from it. It can't be used this way again until the next dawn.</p>"))
      .toEqual([{ name: "Detect Thoughts", charges: null, maxCharges: null, dc: 13, castAtLevel: null }]);
  });

  it("reads a spell cast at will as free", () => {
    expect(summary("<p>While you wear this item, you can cast the Detect Magic spell from it at will.</p>")).toEqual([
      { name: "Detect Magic", charges: 0, maxCharges: null, dc: null, castAtLevel: null },
    ]);
  });

  it("reads 'without expending a charge' as free", () => {
    expect(summary("<p>The staff has 10 charges. You can cast the Light cantrip from it without expending a charge.</p>")).toEqual([
      { name: "Light", charges: 0, maxCharges: null, dc: null, castAtLevel: null },
    ]);
  });

  it("frees an 'at will' spell that ends a sentence of separate casts", () => {
    const spells = summary("<p>The rod has 5 charges. You can expend 1 charge to cast Fireball, or you can cast Detect Magic at will.</p>");
    expect(spells.find((spell) => spell.name === "Fireball")?.charges).toBe(1);
    expect(spells.find((spell) => spell.name === "Detect Magic")?.charges).toBe(0);
  });

  it("frees every bare name in the last clause of separate casts", () => {
    const spells = summary("<p>The circlet has 6 charges. You can expend 1 charge to cast Fireball, and you can cast the levitate or fly spell on yourself at will.</p>");
    expect(spells.find((spell) => spell.name === "Fireball")?.charges).toBe(1);
    expect(spells.find((spell) => spell.name === "Levitate")?.charges).toBe(0);
    expect(spells.find((spell) => spell.name === "Fly")?.charges).toBe(0);
  });

  it("keeps a later list cast's charges off the last of separate casts", () => {
    const html = "<p>You can cast Light from it at will, and you can cast Fly from it, or expend 1 or more of its charges to cast one of the following spells: Fireball (3 charges) or Shatter (2 charges).</p>";
    const fly = summary(html).find((spell) => spell.name === "Fly");
    expect(fly?.charges).toBeNull();
    expect(fly?.maxCharges).toBeNull();
  });

  it("caps an open charge cost with a maximum later in the sentence", () => {
    expect(summary("<p>You can expend 1 or more of its charges to cast Cure Wounds from it, up to a maximum of 4 charges.</p>")[0])
      .toMatchObject({ name: "Cure Wounds", charges: 1, maxCharges: 4 });
  });

  it("reads a cost per spell level as a cost scaling to its cap", () => {
    const html = "<p>The rod has 9 charges. You can expend charges to cast one of the following spells from it: cure wounds (1 charge per spell level, up to 3rd) or light (no charges).</p>";
    expect(summary(html).find((spell) => spell.name === "Cure Wounds")).toMatchObject({ charges: 1, maxCharges: 3 });
    expect(summary("<p>You can cast Cure Wounds from it (1 charge per spell level, up to 6 charges).</p>")[0].maxCharges)
      .toBe(6);
    expect(summary("<p>You can cast Cure Wounds from it (1 charge per spell level).</p>")[0])
      .toMatchObject({ charges: 1, maxCharges: Number.POSITIVE_INFINITY });
  });

  it("reads no spell inside a longer name the compendium lacks", () => {
    const html = "<p>As an action, you can cast the moonbeam spell (2 charges) or the child of light and darkness spell (8 charges).</p>";
    expect(summary(html).map((spell) => spell.name)).toEqual(["Moonbeam"]);
    expect(summary("<p>You can use an action to cast either circle of death or dominate monster from the whip.</p>").map((spell) => spell.name))
      .toEqual(["Circle of Death", "Dominate Monster"]);
  });

  it("reads a lasting spell effect as free", () => {
    expect(summary("<p>While you wear the circlet, you are always under the effect of the Bless spell.</p>")[0])
      .toMatchObject({ name: "Bless", charges: 0 });
  });

  it("reads being under a spell's effects as a cast only when it lasts", () => {
    expect(parse("<p>For the next hour, you are under the effects of the Fly spell.</p>")).toEqual([]);
    expect(summary("<p>While wearing this cloak, you are under the effects of the Tongues spell.</p>").map((spell) => spell.name))
      .toEqual(["Tongues"]);
  });

  it("reads a list entry's cost past a spaced footnote mark", () => {
    const html = "<p>You can expend charges to cast the following spells (save DC 15).</p><p>Shield (1 charge)</p><p>Fireball * (3 charges ; the flames are oily)</p>";
    expect(summary(html).map((spell) => [spell.name, spell.charges])).toEqual([["Shield", 1], ["Fireball", 3]]);
  });

  it("reads the item's own fixed spell attack bonus, not a bonus to the caster's", () => {
    const html = "<p>You can expend 1 or more of its charges to cast one of the following spells from it (save DC 15, attack bonus +7): ray of frost (no charges) or fireball (3 charges).</p>";
    expect(parse(html).map((spell) => [spell.name, spell.attack])).toEqual([["Ray of Frost", 7], ["Fireball", 7]]);
    expect(parse("<p>You can use an action to cast the ray of frost cantrip from it, using a spell attack bonus of +8.</p>")[0].attack).toBe(8);
    expect(parse("<p>You gain a +1 bonus to spell attack rolls, and you can cast the ray of frost cantrip from it.</p>")[0].attack).toBeNull();
    expect(parse("<p>You can cast Fireball (level 5 version, +11 to hit) from the lantern.</p>")[0].attack).toBe(11);
    expect(parse("<p>You can use an action to cast the fireball spell from the gloves (save DC 16, spell attack +8).</p>")[0].attack).toBe(8);
    expect(parse("<p>You can cast the ray of frost cantrip (spell attack +7 to hit or your spellcasting attack modifier, whichever is higher).</p>")[0].attack)
      .toBeNull();
    expect(parse("<p>You know the ray of frost cantrip (+7 to hit or your spellcasting attack modifier, whichever is higher).</p>")[0].attack)
      .toBeNull();
  });

  it("reads no cast where being under a spell's effects is the condition", () => {
    expect(parse("<p>While you are under the effect of the Fly spell, you have advantage on Dexterity saving throws.</p>")).toEqual([]);
  });

  it("reads the next sentence's cost and level for the spell before it", () => {
    expect(summary("<p>You can expend 1 or more of its charges to cast the fog cloud spell from it. For 1 charge, you cast the 2nd-level version of the spell.</p>")[0])
      .toMatchObject({ name: "Fog Cloud", charges: 1, castAtLevel: 2 });
    expect(summary("<p>You can use an action to cast the light spell from it. For 2 charges, you can cast daylight.</p>").find((spell) => spell.name === "Light"))
      .toMatchObject({ charges: null, castAtLevel: null });
  });

  it("reads a worded cost and cap from a table's charge cell", () => {
    const html = "<p>You can expend charges to cast one of the spells on the following table from it.</p><table><thead><tr><th>Spell</th><th>Charge Cost</th></tr></thead><tbody><tr><td>Cure Wounds</td><td>1 charge per spell level (maximum 3 for a level 3 spell)</td></tr><tr><td>Lesser Restoration</td><td>2</td></tr></tbody></table>";
    expect(summary(html)).toEqual([
      { name: "Cure Wounds", charges: 1, maxCharges: 3, dc: null, castAtLevel: null },
      { name: "Lesser Restoration", charges: 2, maxCharges: null, dc: null, castAtLevel: null },
    ]);
  });

  it("reads no cost from the item's pool in the same sentence", () => {
    expect(summary("<p>This wand has 7 charges, and while holding it you can use an action to cast the fireball spell from it.</p>")[0])
      .toMatchObject({ name: "Fireball", charges: null });
  });

  it("caps an open charge cost at its stated maximum", () => {
    expect(summary("<p>You can expend any number of its charges to cast Cure Wounds (maximum of 4 charges).</p>")).toEqual([
      { name: "Cure Wounds", charges: 1, maxCharges: 4, dc: null, castAtLevel: null },
    ]);
    expect(summary("<p>You can expend any number of its charges to cast Cure Wounds.</p>")[0].maxCharges).toBe(Number.POSITIVE_INFINITY);
    expect(summary("<p>You can expend 1 or more of its charges to cast Fireball (maximum of 3 charges).</p>")[0].maxCharges).toBe(3);
  });

  it("matches British spellings through the alias table", () => {
    expect(summary("<p>You may cast the Light cantrip at will, and you may cast the spell Colour Spray at 1st level once per day.</p>")).toEqual([
      { name: "Light", charges: null, maxCharges: null, dc: null, castAtLevel: null },
      { name: "Color Spray", charges: null, maxCharges: null, dc: null, castAtLevel: 1 },
    ]);
  });

  it("names the wizard's spell for the SRD's generic name when the compendium holds both", () => {
    const html = "<p>You can use an action to cast arcane hand or floating disk from the rod.</p>";
    const spellNames = ["Arcane Hand", "Bigby's Hand", "Floating Disk", "Tenser's Floating Disk"];
    expect(ItemDescriptionSpells.parse(html, { spellNames }).map((spell) => spell.name)).toEqual(["Bigby's Hand", "Tenser's Floating Disk"]);
    expect(ItemDescriptionSpells.parse(html, { spellNames: ["Arcane Hand", "Floating Disk"] }).map((spell) => spell.name))
      .toEqual(["Arcane Hand", "Floating Disk"]);
  });

  it("reads no spell another creature gains the effects of", () => {
    expect(parse("<p>You touch a creature with the rod. That creature also gains the effects of the bless spell until it finishes a long rest.</p>")).toEqual([]);
  });

  it("keeps a later cast clause's charges off the free spell before it", () => {
    const html = "<p>The rod has 6 charges. While holding it, you can use an action to cast command from it or to expend 1 or more of its charges to cast one of the following spells (save DC 15) from it: hold person (2 charges) or hold monster (5 charges).</p>";
    expect(summary(html)).toEqual([
      { name: "Command", charges: null, maxCharges: null, dc: 15, castAtLevel: null },
      { name: "Hold Person", charges: 2, maxCharges: null, dc: 15, castAtLevel: null },
      { name: "Hold Monster", charges: 5, maxCharges: null, dc: 15, castAtLevel: null },
    ]);
  });

  it("returns nothing without a spell name list", () => {
    expect(ItemDescriptionSpells.parse("<p>You can cast Fireball.</p>", { spellNames: [] })).toEqual([]);
  });
});

describe("ItemDescriptionSpells.blocks", () => {
  it("splits paragraphs, list items and table rows, and records emphasised runs", () => {
    const blocks = ItemDescriptionSpells.blocks("<p>A <strong>fireball</strong>&nbsp;spell.</p><ul><li>One</li></ul><table><tr><th>Spell</th></tr><tr><td>Shield</td></tr></table>");
    expect(blocks.map((block) => [block.kind, block.text])).toEqual([
      ["para", "A fireball spell."],
      ["item", "One"],
      ["header", "Spell"],
      ["row", "Shield"],
    ]);
    expect([...blocks[0].emphasis]).toEqual(["fireball"]);
  });
});
