import DDBEnricherData from "../data/DDBEnricherData";
import { itemProperty } from "./_ItemActivities";
import { damagePatch, instantDuration, limitedUses, permanentDuration, specialRange, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Kharash's Promise (Frontiers of Eberron: Quickstone), an artifact horn. Its +3 applies to spell
 * attacks and save DCs of Bard spells: the attack bonus is a dnd5e rule bonus filtered to Bard
 * spells. dnd5e has no save DC bonus limited to one caster's spells, so the DC bonus is an AC5e
 * modifyDC on Bard spells, and without AC5e an effect of its own raising every spell save DC, to
 * disable while casting another class's spells (and on a character with no Bard levels). Surety of Dominance keeps DDB's
 * Charmed and Frightened immunities, and its 4d10 Psychic retort is a damage activity of its own. Promised End is the DC 20 Charisma save (once
 * per 13 days, restored by hand): the failed target's Hit Point maximum drops by 1 at the start of
 * each of its turns (described). The random properties are left to the DM. DDB's parse merged the
 * retort into the save.
 */
export default class KharashsPromise extends DDBEnricherData {

  static END = "Promised End";

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get activity(): IDDBActivityData {
    return {
      name: KharashsPromise.END,
      addItemConsume: true,
      activationCondition: "Blow the horn: one creature you can see that can hear it",
      overrideActivation: true,
      targetType: "creature",
      noTemplate: true,
      data: {
        range: specialRange("A creature you can see that can hear the horn (1 mile)"),
        target: targetPatch({
          type: "creature",
          count: "1",
          choice: false,
          template: templatePatch({ count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "ft" }),
          override: true,
        }),
        duration: permanentDuration(),
        damage: damagePatch({ onSave: "none", includeBase: false, parts: [] }),
      } as Partial<I5eActivity>,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemProperty("Surety of Dominance", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        damageParts: [DDBEnricherData.basicDamagePart({ number: 4, denomination: 10, types: ["psychic"] })],
        condition: "While attuned, a creature targets you with a magical effect that would cause you to be Charmed or Frightened",
        range: specialRange("The creature that targeted you"),
        noeffect: true,
        data: { duration: instantDuration() } as Partial<I5eActivity>,
      }),
    ];
  }

  override get override(): IDDBOverrideData {
    return { uses: limitedUses({ max: "1" }), retainUseSpent: true };
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Kharash's Promise",
        options: {
          transfer: true,
          durationSeconds: null,
          expiry: null,
          description: "+3 to spell attack rolls of your Bard spells. You can't be Charmed or Frightened.",
        },
        changes: [
          helper.conditionImmunityChange("charmed"),
          helper.conditionImmunityChange("frightened"),
          helper.ruleBonusChange("attack", "3", {
            conditions: [helper.SPELL_ATTACK_FILTER, helper.classSpellFilter(DDBEnricherData.classIdentifier("Bard"))],
          }),
        ],
      },
      {
        name: "Kharash's Promise: Bard Spell DCs",
        ac5eOnly: true,
        options: { transfer: true, durationSeconds: null, expiry: null, description: "+3 to the saving throw DCs of your Bard spells." },
        ac5eChanges: [
          helper.ac5eChange(`bonus=3; isSpell && item.classIdentifier === '${DDBEnricherData.classIdentifier("Bard")}'`, 20, "flags.automated-conditions-5e.save.modifyDC"),
        ],
      },
      {
        name: "Kharash's Promise: Bard Spell DCs",
        ac5eNever: true,
        options: {
          transfer: true,
          durationSeconds: null,
          expiry: null,
          description: "+3 to the saving throw DCs of your Bard spells. dnd5e can't limit a save DC bonus to one class's spells, so this raises every spell save DC: disable it while casting a spell that isn't a Bard spell, and on a character with no Bard levels.",
        },
        changes: [helper.signedAddChange("3", 20, "system.bonuses.spell.dc")],
      },
      {
        name: KharashsPromise.END,
        activityMatch: KharashsPromise.END,
        options: {
          transfer: false,
          durationSeconds: null,
          expiry: null,
          description: "The creature's Hit Point maximum is reduced by 1 at the start of each of its turns until it dies, the horn's bearer dies, they are no longer on the same plane, or a Wish ends it. As a Bonus Action it can teleport to an unoccupied space within 5 feet of the bearer.",
        },
      },
    ];
  }

}
