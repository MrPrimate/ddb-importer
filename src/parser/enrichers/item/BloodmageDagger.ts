import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { ACTOR_PROF_ATTACK_BONUS, itemActivity, itemFeature, itemHeal, itemUses } from "./_ItemActivities";
import { feetRange, instantDuration, targetPatch } from "../data/ActivityShapes";

/**
 * Bloodmage Dagger (The Griffon's Saddlebag: Book One): a +1 dagger (DDB's bonus) and spellcasting
 * focus with 5 charges, 1d3 + 2 back at dusk (the text's). A charge and a Magic action make a melee
 * spell attack against a living creature within 5 feet (Crimson Dagger: 3d6 + your spellcasting
 * modifier necrotic, in place of DDB's restricted attack); you regain hit points equal to the
 * necrotic damage dealt unless the target is a construct, plant or undead (Blood Siphon). Charges
 * can also raise a 1st- to 3rd-level slot one level each, up to 5th (Empower Spell, consumption
 * scaling spending a Hit Die per charge); rolling those Hit Dice as necrotic damage to you, ignoring
 * resistance and immunity, and the spell failing if it drops you to 0, are in its condition.
 */
export default class BloodmageDagger extends WeaponProperties {

  static CRIMSON = "Crimson Dagger";

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.stopDefaultActivity) return [];
    const necrotic = [DDBEnricherData.basicDamagePart({ number: 3, denomination: 6, bonus: "@mod", type: "necrotic" })];
    const empower = itemFeature("Empower Spell", {
      charges: "1",
      condition: "When you cast a spell with a level 1, 2 or 3 spell slot that targets only you or one creature: each charge raises the slot one level, to level 5 at most. You also spend a Hit Die per charge: roll them and take that much Necrotic damage, which ignores Resistance and Immunity. If it drops you to 0 Hit Points, the spell fails and you are Unconscious",
    });
    empower.overrides = {
      ...empower.overrides,
      addScalingMode: "amount",
      addConsumptionScalingMax: "4",
      additionalConsumptionTargets: [{ type: "hitDice", target: "smallest", value: "1", scaling: { mode: "amount", formula: "" } }],
    };
    const activities = [
      itemActivity(BloodmageDagger.CRIMSON, DDBEnricherData.ACTIVITY_TYPES.ATTACK, {
        allowCritical: true,
        noConsumeTargets: false,
        addItemConsume: true,
        itemConsumeValue: "1",
        // the importer leaves attacks visible unattuned; this one is the dagger's magic
        requireMagic: true,
        data: {
          attack: { ability: "spellcasting", bonus: "", flat: false, type: { value: "melee", classification: "spell" } },
          damage: { includeBase: false, parts: necrotic },
          duration: instantDuration(),
        },
      }, {
        generateAttack: true,
        generateDamage: true,
        damageParts: necrotic,
        activationOverride: {
          type: "action",
          value: 1,
          condition: "Holding the dagger, against a living creature you can see within 5 feet: an illusory crimson dagger sweeps out. Use Blood Siphon on a hit. Roll it one-handed: a thrown mode would spend the dagger",
        },
        rangeOverride: feetRange("5"),
        targetOverride: targetPatch({
          type: "creature",
          count: "1",
          choice: false,
          template: {},
          override: true,
        }) as IDDBActivityBuild["targetOverride"],
      }),
      itemHeal("Blood Siphon", DDBEnricherData.basicDamagePart({ bonus: "0", types: ["healing"] }), {
        condition: "Crimson Dagger hits a creature that is not a Construct, Plant or Undead: enter the Necrotic damage dealt as a situational bonus",
        selfTarget: true,
      }),
      empower,
    ];
    // none follows a dagger hit; midi would otherwise roll them on every one
    for (const activity of activities) {
      foundry.utils.setProperty(activity, "overrides.midiOtherActivityCompatible", false);
    }
    return activities;
  }

  override get override(): IDDBOverrideData {
    return {
      ...itemUses(this, "5", [{ period: "dusk", type: "formula", formula: "1d3 + 2" }]),
      // dnd5e adds the dagger's magic bonus and proficiency term to every attack it makes, but Crimson
      // Dagger is a spell attack: your Proficiency Bonus whether or not you are proficient with
      // daggers, and no magic bonus. @item.magicalBonus resolves to 0 in an attack bonus, so the
      // parsed bonus is written in
      func: ({ enricher }) => {
        const system = enricher.data.system as { magicalBonus?: number | null; activities?: Record<string, I5eActivity> };
        const attacks = Object.values(system.activities ?? {}).filter((activity) => activity.type === "attack") as I5eAttackActivity[];
        // the parser reads "melee spell attack" in the text as the dagger's own classification
        for (const attack of attacks) {
          if (attack.name === BloodmageDagger.CRIMSON || !attack.attack?.type) continue;
          attack.attack.type.classification = "weapon";
        }
        const bonus = Number(system.magicalBonus ?? 0);
        const crimson = attacks.find((activity) => activity.name === BloodmageDagger.CRIMSON);
        if (crimson?.attack) crimson.attack.bonus = bonus > 0 ? `${ACTOR_PROF_ATTACK_BONUS} - ${bonus}` : ACTOR_PROF_ATTACK_BONUS;
      },
    };
  }

}
