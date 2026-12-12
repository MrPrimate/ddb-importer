/**
 * Pins for the reader that finds the creatures a monster feature calls. All wording here is
 * synthetic, written to the shapes D&D Beyond uses: the "singular;plural" residue of its monster
 * tag, plain names after a count, book references, stand-in stat blocks and challenge ratings.
 * The real text is covered by the monsters audit.
 */
import { monsterLinksToResidue, parseRise, parseRises, parseSummon, parseSummonDuration, parseSummonRange } from "../../../src/parser/enrichers/monster/Generic/_SummonText";

function names(text: string, self = ""): string[] {
  return (parseSummon(text, self)?.creatures ?? []).map((c) => `${c.upTo ? "<=" : ""}${c.count} ${c.name}`);
}

describe("the tag residue", () => {
  it("reads a dice count and the singular name", () => {
    expect(names("The ogre magically calls 1d4 cave rat;cave rats. Each appears in an unoccupied space within 30 feet."))
      .toEqual(["1d4 Cave Rat"]);
  });

  it("reads a whole list, with a number word at the end", () => {
    expect(names("A fiend has a 50 percent chance of summoning 1d8 imp;imps, 1d6 hound;hounds, or one ogre."))
      .toEqual(["1d8 Imp", "1d6 Hound", "1 Ogre"]);
  });

  it("shares a count across an or", () => {
    expect(names("She magically calls 2d4 swarm of moths;swarms of moths or swarm of mice;mice."))
      .toEqual(["2d4 Swarm of Moths", "2d4 Swarm of Mice"]);
  });

  it("carries up to across the list it heads", () => {
    expect(names("Up to five husk;husks or ghast;ghasts appear in unoccupied spaces within 30 feet of the lord."))
      .toEqual(["<=5 Husk", "<=5 Ghast"]);
  });

  it("keeps a bonus on the dice and a book suffix on the name", () => {
    expect(names("The captain summons 1d4 + 1 marsh wraith (XYZ);marsh wraiths, who appear in unoccupied spaces."))
      .toEqual(["1d4 + 1 Marsh Wraith (XYZ)"]);
  });

  it("adds what a later calling sentence offers instead", () => {
    expect(names("He magically calls 2d4 swarm of moths;swarms of moths. While outdoors, he can call 3d6 hound;hounds instead."))
      .toEqual(["2d4 Swarm of Moths", "3d6 Hound"]);
  });

  it("is not fooled by a semicolon that ends a clause", () => {
    expect(parseSummon("Rain causes rivers to fill or overflow their banks; snow forms deep drifts.")).toBeNull();
  });

  it("does not run a second calling into the name before it", () => {
    expect(names("He magically calls 4d6 bat;bats or swarm of moths;swarms of moths, or he magically calls 2d6 imp;imps."))
      .toEqual(["4d6 Bat", "4d6 Swarm of Moths", "2d6 Imp"]);
  });
});

describe("names with no residue", () => {
  it("are read after a count when the text says they arrive", () => {
    expect(names("The priest summons a stone elemental. It appears in an unoccupied space within 60 feet of its summoner."))
      .toEqual(["1 Stone Elemental"]);
  });

  it("never take the 'and' after an initiative count", () => {
    expect(names("A Test Hound appears in an unoccupied space within 30 feet of the lord, acting after the lord on Initiative count 20 and under the lord's direct control."))
      .toEqual(["1 Test Hound"]);
  });

  it("take a stand-in named by the same statistics", () => {
    expect(names("The elder magically animates one or two shrubs it can see within 30 feet of it. These shrubs have the same statistics as a bramble giant, except they can't speak. The shrub remains animate for 1 day or until it dies; or until the elder takes a bonus action to turn it back into an inanimate shrub."))
      .toEqual(["<=2 Bramble Giant"]);
  });

  it("take a stand-in named by statistics like another's", () => {
    expect(names("The cairn magically animates up to two stones it can see within 60 feet of it. A stone has statistics like those of a cairn warden, except it has Intelligence 1 and Charisma 1."))
      .toEqual(["<=2 Cairn Warden"]);
  });

  it("read any count word after a bare 'animate'", () => {
    expect(names("The elder can animate seven shrubs it can see within 30 feet of it. Each shrub uses the Bramble Giant stat block."))
      .toEqual(["7 Bramble Giant"]);
  });

  it("name no stand-in from 'any beast' or a creature it is imitating", () => {
    expect(names("The elder animates two shrubs. Each shrub uses the statistics of any beast it has touched.")).toEqual([]);
    expect(names("The elder animates two shrubs. Each shrub uses the stat block of the beast it is imitating.")).toEqual([]);
  });

  it("take a named stand-in whose name holds a pronoun, and a later reference after a descriptive one", () => {
    expect(names("The elder animates two shrubs. Each shrub uses the He Who Watches stat block.")).toEqual(["2 He Who Watches"]);
    expect(names("The elder animates two shrubs. A shrub uses the statistics of any beast it has eaten; otherwise it uses the Bramble Giant stat block.")).toEqual(["2 Bramble Giant"]);
  });

  it("take a stand-in that uses a named stat block", () => {
    const summon = parseSummon("The elder magically animates up to two shrubs it can see within 30 feet of itself. Each shrub uses the Bramble Giant stat block, except it can't speak. A shrub remains animate for 1 day.");
    expect(summon?.creatures.map((c) => `${c.upTo ? "<=" : ""}${c.count} ${c.name}`)).toEqual(["<=2 Bramble Giant"]);
    expect(summon?.range).toBe("30");
    expect(summon?.duration).toEqual({ value: "1", units: "day" });
  });

  it("read what a calling turns its vessel into", () => {
    expect(names("The test bloom animates one corpse in its stem, turning it into a ghoul (see the Big Book ). The ghoul appears in an unoccupied space within 5 feet of the bloom."))
      .toEqual(["1 Ghoul"]);
  });

  it("skip the vessel a creature is made from", () => {
    expect(names("The binder animates a rune on its arm that becomes a Wight;wight in an unoccupied space within 5 feet."))
      .toEqual(["1 Wight"]);
  });

  it("read creatures that rise from the monster's remains", () => {
    expect(names("When the test hulk dies, five zombie;zombies rise from its remains.")).toEqual(["5 Zombie"]);
  });

  it("read a creature that shares the monster's space", () => {
    expect(names("The test hag disgorges a swarm of rats, which occupies the same space as the hag.")).toEqual(["1 Swarm of Rats"]);
  });

  it("read creatures that arise in unoccupied spaces, past a book note", () => {
    expect(names("The test herder pulls spirits from below; 1d4 wisp;wisps (without their light; see the Big Book ) arise in unoccupied spaces within 20 feet of it."))
      .toEqual(["1d4 Wisp"]);
  });

  it("read an object that transforms into a creature with its own entry", () => {
    expect(names("The test witch flings a shard of frost into a space it can see within 20 feet of it, where the shard magically transforms into an ice mephit (see its entry in the Big Book ). The mephit obeys the witch."))
      .toEqual(["1 Ice Mephit"]);
    expect(names("The test druid magically transforms into a giant elk for 1 hour.")).toEqual([]);
    expect(names("The test witch throws a shard, which magically transforms into an ice mephit;Ice Mephit (see its entry in the Big Book )."))
      .toEqual(["1 Ice Mephit"]);
  });

  it("read a creature the monster regurgitates", () => {
    expect(names("The test horror regurgitates a gibbering mouther in an unoccupied space within 5 feet of it.")).toEqual(["1 Gibbering Mouther"]);
  });

  it("are refused when nothing arrives anywhere", () => {
    expect(parseSummon("The mage summons a cone of silver fire.")).toBeNull();
  });

  it("let a trailing book reference vouch for the whole list", () => {
    expect(names("The conjurer magically summons a red sprite, a blue sprite, or a green sprite (all appear in the Big Book )."))
      .toEqual(["1 Red Sprite", "1 Blue Sprite", "1 Green Sprite"]);
  });

  it("drop a plain noun when the text marks real stat blocks beside it", () => {
    expect(names("It releases a piercing cry similar to a wounded bat. Next round, 1d6 bat;bats arrive."))
      .toEqual(["1d6 Bat"]);
  });

  it("are cut back to the singular after a count of several", () => {
    expect(names("If the commander is hurt, 1d4 + 1 grave soldiers appear in unoccupied spaces within 30 feet of it."))
      .toEqual(["1d4 + 1 Grave Soldier"]);
  });

  it("skip what follows a preposition and the feature's own rest wording", () => {
    expect(names("She summons the spirit of a fallen scout, which appears as a shade (see the Big Book ) in an unoccupied space."))
      .toEqual(["1 Shade"]);
    expect(names("Recharges after a Short or Long Rest. The golem summons 1d4 wisp;wisps.")).toEqual(["1d4 Wisp"]);
  });

  it("skip a lone compound adjective that opens a run of them", () => {
    expect(parseSummon("The devil magically calls one gem-crusted, fiendish suit of armor. The called creature arrives in 1d4 rounds."))
      .toBeNull();
  });
});

describe("stand-ins and its own kind", () => {
  it("uses the stat block the text points at", () => {
    expect(names("It howls and magically summons three hunting dogs (use the Jackal stat block) that appear in unoccupied spaces."))
      .toEqual(["3 Jackal"]);
    expect(names("The denizens rise up, causing 2d4 giant gnats (use the statistics of a giant fly) to appear in unoccupied spaces."))
      .toEqual(["2d4 Giant Fly"]);
  });

  it("falls back to the stand-in when the thing summoned is no stat block", () => {
    expect(names("The dryad magically summons a mount, which appears in an unoccupied space. The mount uses the stat block of an ibex (see the Big Book ) with changes."))
      .toEqual(["1 Ibex"]);
  });

  it("names the summoner for creatures of its kind, without the variant suffix", () => {
    expect(names("The sprite has a 25 percent chance of summoning 1d4 sprites of its kind.", "Ash Sprite (Summoner Variant)"))
      .toEqual(["1d4 Ash Sprite"]);
  });
});

describe("challenge ratings, chance, delay, range and duration", () => {
  it("reads a challenge rating summon with its creature type", () => {
    const summon = parseSummon("The gnome magically calls 1d4 devils with a challenge rating of 4 or lower. The called Fiends arrive in 1d4 rounds.");
    expect(summon?.creatures).toEqual([]);
    expect(summon?.challenge).toEqual({ count: "1d4", cr: "4", types: ["fiend"] });
    expect(summon?.delay).toBe("1d4");
  });

  it("reads the chance of the summoning, and no other chance", () => {
    expect(parseSummon("A fiend has a 30 percent chance of summoning one imp. It appears in an unoccupied space.")?.chance).toBe("30");
    expect(parseSummon("The kobold releases 1 weasel into an unoccupied space. Each turn there is a 50 percent chance that the weasel flees.")?.chance)
      .toBeNull();
  });

  it("reads the range said with the creatures, not an earlier option's", () => {
    const summon = parseSummon("It throws a pot at a point within 20 feet. Or the kobold summons 1 weasel, which appears in an unoccupied space within 5 feet of it.");
    expect(summon?.range).toBe("5");
    expect(parseSummonRange("The creatures appear within 60 feet of the caller.")).toBe("60");
  });

  it("reads how long they stay", () => {
    expect(parseSummonDuration("The Beasts remain for 1 hour, until the lord dies.")).toEqual({ value: "1", units: "hour" });
    expect(parseSummonDuration("The thing vanishes after 1 minute.")).toEqual({ value: "1", units: "minute" });
    expect(parseSummonDuration("It obeys the caller.")).toBeNull();
  });

  it("separates paragraphs the monster parser runs together", () => {
    expect(names("The fiend attempts a magical summoning.A pit lord summons 2d4 imp;imps, or one ogre with no chance of failure."))
      .toEqual(["2d4 Imp", "1 Ogre"]);
  });
});

describe("monster links, as a monster fetched by id carries them", () => {
  const link = (id: number, slug: string, label: string) =>
    `<a class="tooltip-hover monster-tooltip" href="/monsters/${id}-${slug}" data-tooltip-href="/monsters/${id}-tooltip">${label}</a>`;
  const html = `<p><em><strong>Call Vermin (1/Day).</strong></em> The caller magically calls <span data-dicenotation="2d4">2d4</span> ${link(101, "swarm-of-moths", "swarms of moths")} or ${link(102, "swarm-of-mice", "mice")}, or one ${link(103, "hag-s-cat", "hag's cat")}.</p>`;

  it("become the residue form, with the creature's id kept by name", () => {
    const { html: rewritten, ids } = monsterLinksToResidue(html);
    expect(rewritten).toContain("swarm of moths;swarms of moths");
    expect(rewritten).toContain("swarm of mice;mice");
    expect([...ids]).toEqual([["swarm of moths", 101], ["swarm of mice", 102], ["hag's cat", 103]]);
  });

  it("then read exactly as the residue does", () => {
    const text = monsterLinksToResidue(html).html.replace(/<[^>]+>/g, "");
    expect(names(text)).toEqual(["2d4 Swarm of Moths", "2d4 Swarm of Mice", "1 Hag's Cat"]);
  });

  it("leave text without links alone", () => {
    expect(monsterLinksToResidue("<p>1d4 cave rat;cave rats</p>")).toEqual({ html: "<p>1d4 cave rat;cave rats</p>", ids: new Map() });
  });
});

describe("a victim that rises under control", () => {
  it.each([
    ["If the cursed target drops to 0 Hit Points, it instead becomes a Wereowl under the DM's control.", "Wereowl", "become"],
    ["A Humanoid slain by this attack rises 12 hours later as a Mire Zombie under the bogwight's control.", "Mire Zombie", "rise"],
    ["A creature slain by this bite rises the following dusk as a thrall wight;thrall wights under the crone's control.", "Thrall Wight", "rise", "A creature slain by this bite rises the following dusk as a thrall wights under the crone's control."],
    ["A Humanoid that dies of the rot rises as a husk (see the Monster Manual ) under the rotlord's control.", "Husk", "rise"],
    ["A creature killed this way rises as a gloom shade under its control.", "Gloom Shade", "rise"],
    ["A creature slain by this attack rises as a lemure 1 hour later under the control of the devil.", "Lemure", "rise"],
    ["A creature slain by this attack rises as a zombie one hour later under its control.", "Zombie", "rise"],
  ])("reads %s", (text, name, verb, sentence = text) => {
    expect(parseRise(`Bite. Hit: 5 (1d6 + 2) Piercing damage. ${text}`)).toEqual({ name, verb, sentence });
  });

  it("summons the stat block a victim's form uses", () => {
    expect(parseRise("Hit: 6 (1d8 + 2) Piercing damage. A Humanoid slain by this bite becomes a moon hound under the test witch's control (use the Werewolf stat block).")?.name)
      .toBe("Werewolf");
  });

  it("splits a paragraph glued to the one before", () => {
    expect(parseRise("The target dies if its hit point maximum is reduced to 0.A humanoid slain by this attack rises as a zombie under its control.")?.sentence)
      .toBe("A humanoid slain by this attack rises as a zombie under its control.");
  });

  it("reads each creature a victim can rise as", () => {
    const zombie = "If a Humanoid dies of the rot, it rises 1 minute later as a mire zombie under the bogwight's control.";
    const brute = "If a Large Giant dies of the rot, it rises 1 minute later as a mire brute under the bogwight's control.";
    expect(parseRises(`Rot. The disease festers. ${zombie} ${brute}`)).toEqual([
      { name: "Mire Zombie", verb: "rise", sentence: zombie },
      { name: "Mire Brute", verb: "rise", sentence: brute },
    ]);
  });

  it("keeps each trigger of a creature named twice", () => {
    const humanoid = "A Humanoid slain by this bite rises 1 minute later as a zombie under the bogwight's control.";
    const giant = "A Giant slain by this bite rises at dusk as a zombie under the bogwight's control.";
    expect(parseRises(`Bite. Hit: 5 (1d6 + 2) Piercing damage. ${humanoid} ${giant}`)).toEqual([
      { name: "Zombie", verb: "rise", sentence: `${humanoid} ${giant}` },
    ]);
  });

  it("reads a creature rising as one in a place, with its control in the next sentence", () => {
    const rise = "The target's spirit rises as a Shade in the space of its corpse. This shade is under the test wight's control.";
    expect(parseRise(`Raise Shade. The test wight targets a corpse within 10 feet of itself. ${rise}`)).toEqual({ name: "Shade", verb: "rise", sentence: rise });
    expect(parseRise("Its head rises as a Grinning Skull in the space of the target's corpse. The skull is under the knight's control.")?.name).toBe("Grinning Skull");
    // the control sentence must open on the risen creature's noun
    expect(parseRise("The target rises as a Shade in its space. The wight is under the lich's control.")).toBeNull();
    // nor on a title that holds the noun
    expect(parseRise("The corpse rises as a Pale Shade in the crypt. The pale shade hunter is under the lich's control.")).toBeNull();
  });

  it("keeps the sentence that sets the rise's condition", () => {
    const text = "Hit: 7 (2d4 + 2) Bludgeoning damage. If the target drops to 0 Hit Points from this attack, it dies. Its head rises as a Grinning Skull in its space. The skull is under the knight's control.";
    expect(parseRise(text)?.sentence).toBe("If the target drops to 0 Hit Points from this attack, it dies. Its head rises as a Grinning Skull in its space. The skull is under the knight's control.");
    // behind an outcome label too
    const failure = "Failure: If the victim dies, its soul escapes. The soul rises as a Wisp in its space. The wisp is under the lich's control.";
    expect(parseRise(failure)?.sentence).toBe("If the victim dies, its soul escapes. The soul rises as a Wisp in its space. The wisp is under the lich's control.");
    // a sentence that sets up something else is not the rise's condition
    const unrelated = "If the bell rings, the crypt door opens. The corpse rises as a Wisp in its space. The wisp is under the lich's control.";
    expect(parseRise(unrelated)?.sentence).toBe("The corpse rises as a Wisp in its space. The wisp is under the lich's control.");
    // nor when the rise sentence gives its own
    const own = "When the knight's squire dies, it shouts. If the target dies, its head rises as a Wisp in its space. The wisp is under the knight's control.";
    expect(parseRise(own)?.sentence).toBe("If the target dies, its head rises as a Wisp in its space. The wisp is under the knight's control.");
    const ownOther = "If the target is slain, its body stays. If the moon is full, its shadow rises as a Wisp in the crypt. The wisp is under the lich's control.";
    expect(parseRise(ownOther)?.sentence).toBe("If the moon is full, its shadow rises as a Wisp in the crypt. The wisp is under the lich's control.");
  });

  it("capitalises a name's apostrophe word but not a possessive", () => {
    expect(parseRise("Its head rises as a Death's Skull in its space. The skull is under the knight's control.")?.name).toBe("Death's Skull");
    expect(parseRise("The corpse rises as an o'malley hound in its space. The hound is under the hag's control.")?.name).toBe("O'Malley Hound");
  });

  it("reads a creature rising from the corpse with its control said after", () => {
    const rise = "A Humanoid slain by this breath dies, and an undead gloom shade rises from its corpse and acts right after the drake. The gloom shade is under the drake's control.";
    expect(parseRise(`Gloom Breath. Each creature in that area takes 20 (6d6) Necrotic damage. ${rise}`)).toEqual({ name: "Gloom Shade", verb: "rise", sentence: rise });
  });

  it("reads a linked name's residue and a shortened control reference", () => {
    expect(parseRise("A Humanoid slain by this breath dies, and a gloom shade;Gloom Shade rises from its corpse. The shade is under the drake's control.")?.name).toBe("Gloom Shade");
  });

  it("reads a control reference with other words before it", () => {
    expect(parseRise("When the haunt drops a Humanoid to 0 hit points, the target dies and a wight rises from its corpse. The wight takes its turn right after the haunt's and is under the haunt's control for 1 hour.")?.name).toBe("Wight");
  });

  it.each([
    "When the haunt drops a Humanoid to 0 hit points, a ghoul rises from its corpse. The wight is under the haunt's control.",
    "When the haunt drops a Humanoid to 0 hit points, a frost wight rises from its corpse. The frost giant is under the haunt's control.",
  ])("reads no rise when the control sentence names another creature: %s", (text) => {
    expect(parseRise(text)).toBeNull();
  });

  it("reads the risen creature's noun before a comma", () => {
    expect(parseRise("When the haunt drops a Humanoid to 0 hit points, a wight rises from its corpse. The wight, acting just after the haunt, is under the haunt's control.")?.name).toBe("Wight");
  });

  it("drops the 2024 outcome label before the rise", () => {
    expect(parseRise("Failure: 20 (6d6) Necrotic damage. Failure or Success: A Humanoid slain by this damage dies, and a Gloom Shade rises from the corpse. The gloom shade is under the drake's control.")?.sentence)
      .toBe("A Humanoid slain by this damage dies, and a Gloom Shade rises from the corpse. The gloom shade is under the drake's control.");
  });

  it("keeps the first sentence whole when the rise is in it", () => {
    const text = "At the start of its turn, one corpse can rise as a zombie under its control.";
    expect(parseRise(text)?.sentence).toBe(text);
  });

  it.each([
    "If the target dies, it becomes a creature under the hag's control.",
    "The cursed target becomes an NPC under the DM's control.",
    "The target becomes a thrall under the quori's control.",
    "The creature becomes Charmed by the vampire.",
  ])("reads no stat block in %s", (text) => {
    expect(parseRise(text)).toBeNull();
  });
});
