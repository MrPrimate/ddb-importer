import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Spellfire Bow (The Griffon's Saddlebag: Book Two), a longbow that makes its own arcane arrow when
 * drawn without one, attuned or not, so attunement is optional: +3 to attack and damage, dealing force
 * damage (DDB's). With no arrow to spend, the ammunition property goes, so the attack doesn't ask for
 * arrows. Attuned, you are proficient with it and it is a spellcasting focus (a disabled enchantment
 * to enable then, DDB's focus property dropped), ranged spell attacks take +3 (a disabled effect, in
 * place of DDB's always-on one) and spells of 1st level or higher with a range of 5 feet or more reach
 * 30 feet farther (by hand).
 */
export default class SpellfireBow extends DDBEnricherData {

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Spellfire Bow: Attuned",
        changes: [helper.addChange("3", 20, "system.rolls.attack.rsak.bonus")],
        options: {
          transfer: true,
          disabled: true,
          durationSeconds: null,
          expiry: null,
          description: "While you're attuned to the bow and holding it, you gain a +3 bonus to ranged spell attacks, and spells of 1st level or higher with a range of 5 feet or greater reach 30 feet farther. Enable this effect while attuned.",
        },
      },
      {
        type: "enchant",
        name: "Spellfire Bow: Attuned (Bow)",
        changes: [
          helper.overrideChange("1", 20, "system.proficient"),
          helper.addChange("foc", 20, "system.properties"),
        ],
        options: {
          transfer: true,
          disabled: true,
          durationSeconds: null,
          expiry: null,
          description: "While you're attuned to the bow you are proficient with it and can use it as a spellcasting focus. Enable this effect while attuned.",
        },
      },
    ];
  }

  override get override(): IDDBOverrideData {
    return {
      func: ({ enricher }) => {
        const system = enricher.data.system as { properties?: string[]; activities?: Record<string, I5eActivity> };
        system.properties = (system.properties ?? []).filter((property) => !["amm", "foc"].includes(property));
        // the parser reads "ranged spell attack" in the attuned benefit as the bow's own attack type
        for (const activity of Object.values(system.activities ?? {})) {
          if (activity.type === "attack") foundry.utils.setProperty(activity, "attack.type.classification", "weapon");
        }
      },
    };
  }

  override async cleanup(): Promise<void> {
    // the arcane arrow's +3 works unattuned
    if ("attunement" in this.data.system) foundry.utils.setProperty(this.data, "system.attunement", "optional");
  }

}
