import { logger } from "../../../../lib/_module";
import Generic from "../Generic";

/**
 * Vermin Companions (Circle of Vermin, D&D Beyond Drops December 2026). Wild Companion's Find
 * Familiar may take the Swarm of Bats, Swarm of Piranhas or Swarm of Rats form, so this adds those
 * summons beside the feature: one for a use of Wild Shape, one for a level 1 spell slot, as Wild
 * Companion offers both. The familiar stays fey. Strengthened Swarm (level 6) gives the swarm three
 * times the druid level in extra Hit Points and the Wisdom modifier as an AC bonus; both read the
 * subclass's Greater Vigor scale, which is 0 before level 6. DDB's Underfoot and Biting Menace
 * actions are kept as Generic builds them.
 */
export default class VerminCompanions extends Generic {

  static WILD_SHAPE_ACTIVITY = "Swarm Familiar (Wild Shape)";

  static SPELL_SLOT_ACTIVITY = "Swarm Familiar (Spell Slot)";

  override get addToDefaultAdditionalActivities(): boolean {
    return true;
  }

  get swarmBonuses(): I5eSummonsBonuses {
    const vigor = `@scale.${this.subclassIdentifier("Circle of Vermin")}.greater-vigor`;
    return {
      ac: `min(1, ${vigor}) * @abilities.wis.mod`,
      hp: vigor,
      attackDamage: "",
      saveDamage: "",
      healing: "",
    };
  }

  // the Wild Shape consumption link must not reach the spell slot summon
  override get override(): IDDBOverrideData {
    return {
      ignoredConsumptionActivities: [VerminCompanions.SPELL_SLOT_ACTIVITY],
    };
  }

  _swarmSummon(name: string, wildShape: boolean): IDDBAdditionalActivity {
    return {
      init: {
        name,
        type: Generic.ACTIVITY_TYPES.SUMMON,
      },
      build: {
        generateActivation: true,
        generateConsumption: true,
        generateRange: true,
        generateTarget: true,
        generateDuration: true,
        activationOverride: { type: "action", value: 1, condition: "" },
        durationOverride: { value: "", units: "inst", special: "" },
        ...(wildShape
          ? {}
          : {
            consumptionOverride: {
              targets: [
                {
                  type: "spellSlots",
                  value: "1",
                  target: "1",
                  scaling: { mode: "level", formula: "" },
                },
              ],
              scaling: { allowed: true, max: "9" },
            },
          }),
      },
      overrides: {
        rangeType: "ft",
        rangeValue: 10,
        noTemplate: true,
        ...(wildShape
          ? {
            addItemConsume: true,
            itemConsumeTargetName: "Wild Shape",
          }
          : {}),
        data: {
          creatureTypes: ["fey"],
          bonuses: this.swarmBonuses,
        },
        func: async ({ activity }) => {
          const parser = this.ddbParser;
          // the feature is not a summoning feature in DDB's terms, so the parser built no companion
          // factory for it; the Find Familiar profiles live behind that factory
          if (!("createCompanionFactory" in parser)) return;
          try {
            if (!parser.ddbCompanionFactory) parser.createCompanionFactory();
            await parser.ddbCompanionFactory.addCRSummoning(activity);
          } catch (err) {
            logger.warn("Unable to add the swarm familiar profiles to Vermin Companions", { err, activity });
          }
        },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.is2014) return [];
    return [
      this._swarmSummon(VerminCompanions.WILD_SHAPE_ACTIVITY, true),
      this._swarmSummon(VerminCompanions.SPELL_SLOT_ACTIVITY, false),
    ];
  }

}
