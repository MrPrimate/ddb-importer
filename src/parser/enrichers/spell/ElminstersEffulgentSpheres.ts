import DDBEnricherData from "../data/DDBEnricherData";
import { endSpellChanges, slotLevels } from "./_SelfEnchantSpell";
import { rangePatch, usesPatch } from "../data/ActivityShapes";

/**
 * The spheres are the spell's uses, set by a self-enchantment while it lasts. There is one profile
 * per slot level, each holding that many spheres (six at 6th, one more per level above), since
 * `@item.level` in an enchantment is the spell's own level, not the level it was cast at.
 */
export default class ElminstersEffulgentSpheres extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.ENCHANT;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      targetSelf: true,
      addItemConsume: true,
      itemConsumeValue: "-@item.uses.max",
      data: {
        sort: 1,
        enchant: {
          self: true,
        },
      },
    };
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: {
          name: "Absorb Energy",
          type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
        },
        build: {
          generateAttack: false,
          onsave: false,
        },
        overrides: {
          activationType: "reaction",
          overrideActivation: true,
          removeSpellSlotConsume: true,
          noConsumeTargets: true,
          addItemConsume: true,
          id: "AbsorbEnergySphe",
          data: {
            img: "systems/dnd5e/icons/svg/rosa-shield.svg",
            sort: 2,
            midiProperties: { chooseEffects: true },
          },
        },
      },
      {
        init: {
          name: "Energy Blast",
          type: DDBEnricherData.ACTIVITY_TYPES.ATTACK,
        },
        build: {
          generateAttack: true,
          generateDamage: true,
          generateRange: true,
          generateTarget: true,
          noeffect: true,
          rangeOverride: rangePatch({ units: "ft", value: 120 }),
          targetOverride: {
            affects: {
              type: "enemy",
              count: "1",
            },
          },
        },
        overrides: {
          overrideActivation: true,
          removeSpellSlotConsume: true,
          noConsumeTargets: true,
          activationType: "bonus",
          addItemConsume: true,
          id: "EnergyBlastSpher",
          data: {
            img: "systems/dnd5e/icons/svg/damage/force.svg",
            sort: 3,
            attack: {
              type: { value: "ranged", classification: "spell" },
            },
            // one 3d6 of the caster's chosen type; more spheres, not more damage, at higher levels
            damage: {
              parts: [
                DDBEnricherData.basicDamagePart({
                  number: 3,
                  denomination: 6,
                  types: ["acid", "cold", "fire", "lightning", "thunder"],
                  scalingMode: "none",
                }),
              ],
            },
          },
        },
      },
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const absorb = [
      { type: "Acid", img: "icons/magic/acid/dissolve-bone-white.webp" },
      { type: "Cold", img: "icons/magic/water/barrier-ice-crystal-wall-jagged-blue.webp" },
      { type: "Fire", img: "icons/magic/fire/barrier-wall-flame-ring-yellow.webp" },
      { type: "Lightning", img: "icons/magic/lightning/bolt-strike-blue.webp" },
      { type: "Thunder", img: "icons/magic/sonic/explosion-shock-wave-teal.webp" },
    ].map((element) => {
      return {
        name: `Absorb Energy Sphere: ${element.type}`,
        changes: [
          DDBEnricherData.ChangeHelper.damageResistanceChange(element.type, 1),
        ],
        img: element.img,
        activityMatch: "Absorb Energy",
        options: {
          expiry: "sourceStart",
        },
      };
    }) as IDDBEffectHint[];

    const profiles: IDDBEffectHint[] = slotLevels(6).map(({ level, effectIdLevel }) => ({
      name: `Elminster's Effulgent Spheres (${level} spheres)`,
      type: "enchant",
      // the spell's hour: without it the profile picks up Absorb Energy's start-of-turn expiry
      options: { durationSeconds: 3600, expiry: null },
      changes: [
        DDBEnricherData.ChangeHelper.overrideChange(`${level}`, 20, "system.uses.max"),
        DDBEnricherData.ChangeHelper.overrideChange("charges", 20, "system.uses.per"),
        DDBEnricherData.ChangeHelper.overrideChange("{} (Active)", 90, "name"),
        ...endSpellChanges("activities[enchant]", "Disable Effulgent Spheres"),
        DDBEnricherData.ChangeHelper.overrideChange("[]", 90, "activities[enchant].consumption.targets"),
      ],
      activitiesMatch: ["Cast"],
      data: {
        flags: {
          ddbimporter: {
            activityRiders: ["AbsorbEnergySphe", "EnergyBlastSpher"],
            effectRiders: [],
            effectIdLevel,
          },
        },
      },
    }));
    return [...absorb, ...profiles];
  }

  override get override(): IDDBOverrideData {
    return {
      data: {
        system: {
          uses: usesPatch({
            spent: 0,
            max: "@item.level",
          }),
        },
      },
    };
  }

}
