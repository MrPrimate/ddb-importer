import { DICTIONARY } from "../../../config/_module";
import { utils } from "../../../lib/_module";
import DDBEnricherData from "../data/DDBEnricherData";
import { limitedUses } from "../data/ActivityShapes";

export default class RitualCaster extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return this.is2014 ? null : DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData | null {
    if (!this.is2014) {
      return {
        name: "Quick Ritual",
        activationType: "special",
        activationCondition: "Cast a prepared Ritual spell at its regular casting time without a spell slot",
        data: {
          img: "systems/dnd5e/icons/svg/activity/summon.svg",
        },
        addItemConsume: true,

      };
    }
    return null;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const results: IDDBAdditionalActivity[] = [];

    if (this.ddbParser.isMuncher) return results;

    const chosen = this.ddbEnricher.ddbParser._chosen ?? [];
    // the 2024 feat's spellcasting ability is a choice labelled with the ability's full name
    const abilityOf = (label: string) => DICTIONARY.actor.abilities.find((a) => a.long === label.toLowerCase());
    const ability = chosen.map((c) => abilityOf(c.label)).find((a) => a !== undefined)?.value;
    const spells = chosen.filter((c) => !abilityOf(c.label));

    // DDB can list the same ritual under more than one choice; one cast activity each
    const seen = new Set<string>();
    for (const spell of spells) {

      const name = utils.nameString(spell.label);
      if (seen.has(name)) continue;
      seen.add(name);

      const activity: IDDBAdditionalActivity = {
        init: {
          name,
          type: DDBEnricherData.ACTIVITY_TYPES.CAST,
        },
        build: {
          generateConsumption: false,
          generateUses: false,
          generateSpell: true,
          generateActivation: true,
          spellOverride: {
            ability,
            uuid: undefined,
            properties: [],
            challenge: {
              attack: undefined,
              save: undefined,
              override: false,
            },
            spellbook: this.is2024,
          },
        },
        overrides: {
          addSpellUuid: name,
        },
      };

      results.push(activity);
    }

    return results;
  }

  override get override(): IDDBOverrideData | null {
    return this.is2014
      ? null
      : {
        uses: limitedUses({
          max: "1",
          spent: null,
          period: "lr",
        }),
        retainUseSpent: true,
      };
  }

}
