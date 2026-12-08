import DDBEnricherData from "../data/DDBEnricherData";

/**
 * The feather robes of Humblewood Tales (Corvum, Gallus, Luma, Raptor and Strig, by NAME_HINTS): your
 * Intelligence or Charisma score becomes 22, your choice on attunement (one disabled effect each, to
 * enable the chosen one), and +1 to saving throws (DDB had it on the Corvum robe only). Each feather adds
 * its own benefit: Corvum's Advantage on spell attacks is an AC5e opt-in (its critical against the
 * Surprised is described); Gallus's second ally and Luma's forced reroll are three a day; Raptor's extra
 * damage equal to your character level is a damage roll of every type; Strig's Temporary Hit Points are
 * 2d10 plus the spell's level, entered as the situational bonus.
 */
export default class FeatherRobe extends DDBEnricherData {

  get feather(): string {
    return (/^(\w+) Feather Robe/).exec(this.ddbParser?.originalName ?? this.data.name)?.[1] ?? "";
  }

  override get type(): IDDBActivityType | null {
    switch (this.feather) {
      case "Raptor": return DDBEnricherData.ACTIVITY_TYPES.DAMAGE;
      case "Strig": return DDBEnricherData.ACTIVITY_TYPES.HEAL;
      default: return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
    }
  }

  override get activity(): IDDBActivityData | null {
    const daily: Partial<IDDBActivityData> = {
      addActivityConsume: true,
      data: {
        uses: { spent: 0, max: "3", recovery: [{ period: "day", type: "recoverAll", formula: "" }] },
        duration: { value: "", units: "inst", special: "", override: true },
      },
    };
    switch (this.feather) {
      case "Gallus":
        return {
          name: "Second Ally",
          activationType: "special",
          activationCondition: "You cast a spell that targets only one ally and doesn't have a range of self: target a second ally in range with the same spell",
          overrideActivation: true,
          ...daily,
        };
      case "Luma":
        return {
          name: "Repeat the Save",
          activationType: "reaction",
          activationCondition: "A target succeeds on a saving throw against one of your spells: it repeats the save and must use the new result",
          overrideActivation: true,
          ...daily,
        };
      case "Raptor":
        return {
          name: "Raptor's Dive",
          activationType: "special",
          activationCondition: "You cast a spell that deals damage to a single target after spending some of your movement this turn: the spell deals extra damage of its type",
          overrideActivation: true,
          targetType: "creature",
          targetCount: 1,
          noTemplate: true,
          data: {
            range: { value: null, units: "spec", special: "The spell's target", override: true },
            duration: { value: "", units: "inst", special: "", override: true },
            damage: { parts: [DDBEnricherData.basicDamagePart({ bonus: "@details.level", types: DDBEnricherData.allDamageTypes() })] },
          },
        };
      case "Strig":
        return {
          name: "Night's Vigor",
          activationType: "special",
          activationCondition: "You cast a spell using a spell slot: enter the spell's level as the situational bonus",
          overrideActivation: true,
          targetType: "self",
          rangeSelf: true,
          noTemplate: true,
          data: {
            duration: { value: "", units: "inst", special: "", override: true },
            healing: DDBEnricherData.basicDamagePart({ number: 2, denomination: 10, types: ["temphp"] }),
          },
        };
      default:
        return null;
    }
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    const corvum = this.feather === "Corvum"
      ? " Your spell attacks have Advantage against foes that have not yet acted in this combat, and a spell attack that hits a Surprised creature is a Critical Hit."
      : "";
    const score = (ability: string, label: string): IDDBEffectHint => ({
      name: `Feather Robe: ${label} 22`,
      changes: [helper.upgradeChange("22", 3, `system.abilities.${ability}.value`)],
      options: {
        transfer: true,
        disabled: true,
        durationSeconds: null,
        expiry: null,
        description: `Your ${label} score becomes 22. Enable this effect or the other score's, whichever you chose when you attuned to the robe.`,
      },
    });
    return [
      {
        name: "Feather Robe",
        changes: [helper.unsignedAddChange("+1", 20, "system.rolls.ability.save.bonus")],
        // a foe yet to act: first round, before its turn (as Wand Expert); spell attacks from feature
        // activities too, which AC5e's isSpell misses
        ac5eChanges: this.feather === "Corvum"
          ? [helper.ac5eChange("optin; (actionType.msak || actionType.rsak) && combat.round === 1 && combat.turn < opponentActor.combatTurn; name=Corvum Feather Robe; description=Spell attack against a foe that has not yet acted in this combat", 20, "flags.automated-conditions-5e.attack.advantage")]
          : [],
        options: { transfer: true, durationSeconds: null, expiry: null, description: `+1 bonus to saving throws while you wear the robe.${corvum}` },
      },
      score("int", "Intelligence"),
      score("cha", "Charisma"),
    ];
  }

}
