import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity, itemProperty } from "./_ItemActivities";

/**
 * Heart of Damned Intervention (The Griffon's Saddlebag: Book Two): fire resistance and Infernal
 * (DDB's effect), hellish rebuke as a 2nd-level spell at will (DDB's cast). The curse: attuning deals
 * 15d6 necrotic damage (DDB's damage activity, rebuilt), once per dawn an action summons a devil of
 * CR 6 or lower by its true name for 1 hour (a challenge rating summon of fiends up to CR 6; dnd5e
 * filters by creature type, so picking a devil is by hand), and Channel Damnation replaces Channel
 * Divinity: a Charisma save for the target and everyone within 10 feet of it, 1d12 fire plus your
 * cleric or paladin level, half on a success (one activity per class, spending its pool), and on a failure hellish chains: half speed and 1d12 fire at the start of each turn for up
 * to 1 minute, repeating the save. The radiant-to-necrotic change and the Disadvantage against
 * devils are left to the text.
 */
export default class HeartOfDamnedIntervention extends DDBEnricherData {

  static DAMNATION = "Channel Damnation";
  static CHAINS = "Searing Chains";

  /**
   * Channel Damnation for one of the two classes with Channel Divinity, visible from the level that
   * gains the pool, and the chained creature's end-of-turn repeat save. The item gives no DC, so it is
   * that class's spell save DC (its casting ability), and the damage adds that class's level. dnd5e
   * warns on the sheet about every consumption target it cannot find, hidden activities included, so
   * the pool is spent by identifier only when the imported character has that class's Channel
   * Divinity; otherwise (and on a munched copy) the spend is in the condition.
   */
  damnation(className: string, ability: string, level: number): IDDBAdditionalActivity[] {
    const identifier = className.toLowerCase();
    const hasPool = !this.ddbParser?.isMuncher && this.hasClassFeature({ featureName: "Channel Divinity", className });
    const visibility = { identifier, level: { min: level, max: null } };
    const activity = itemProperty(`${HeartOfDamnedIntervention.DAMNATION} (${className})`, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
      activationType: "action",
      condition: `Replaces your Channel Divinity while cursed${hasPool ? "" : ": spend one use of Channel Divinity"}. Point at a creature you can see within 120 feet: it and each creature within 10 feet of it make a Charisma saving throw`,
      save: { ability: ["cha"], calculation: ability },
      damageParts: [DDBEnricherData.basicDamagePart({ customFormula: `1d12 + @classes.${identifier}.levels`, types: ["fire"] })],
      onSave: "half",
      range: { value: "120", units: "ft" },
      template: { type: "radius", size: "10" } as I5eActivityTarget["template"],
      data: {
        duration: { value: "1", units: "minute", special: "", override: true },
        visibility,
      } as Partial<I5eActivity>,
    });
    return [
      {
        ...activity,
        overrides: hasPool
          ? {
            ...activity.overrides,
            noConsumeTargets: false,
            additionalConsumptionTargets: [{ type: "itemUses", target: `feat:channel-divinity-${identifier}`, value: "1", scaling: { mode: "", formula: "" } }],
          }
          : activity.overrides,
      },
      itemProperty(`Break the Chains (${className})`, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        condition: "At the end of each of its turns, a creature bound by the hellish chains repeats the Charisma saving throw, ending the chains on itself on a success",
        save: { ability: ["cha"], calculation: ability },
        range: { value: null, units: "spec", special: "A creature bound by the chains" },
        noeffect: true,
        data: {
          duration: { value: "", units: "inst", special: "", override: true },
          visibility,
        } as Partial<I5eActivity>,
      }),
    ];
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Attunement Curse",
      activationType: "special",
      activationCondition: "When you attune to the heart, it sears into your body and takes the place of your heart: you take 15d6 necrotic damage and your alignment becomes evil",
      overrideActivation: true,
      noConsumeTargets: true,
      targetSelf: true,
      rangeSelf: true,
      noTemplate: true,
      data: {
        uses: { spent: 0, max: "", recovery: [] },
        duration: { value: "", units: "inst", special: "", override: true },
        damage: {
          parts: [DDBEnricherData.basicDamagePart({ number: 15, denomination: 6, types: ["necrotic"] })],
        },
      } as Partial<I5eActivity>,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      ...this.damnation("Cleric", "wis", 2),
      ...this.damnation("Paladin", "cha", 3),
      itemProperty(HeartOfDamnedIntervention.CHAINS, DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        condition: "A creature bound by the hellish chains takes this damage at the start of each of its turns",
        damageParts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 12, types: ["fire"] })],
        noeffect: true,
        range: { value: null, units: "spec", special: "The creature bound by the chains" },
        data: { duration: { value: "", units: "inst", special: "", override: true } } as Partial<I5eActivity>,
      }),
      itemActivity("Summon Devil", DDBEnricherData.ACTIVITY_TYPES.SUMMON, {
        addActivityConsume: true,
        noConsumeTargets: false,
        data: {
          uses: { spent: 0, max: "1", recovery: [{ period: "dawn", type: "recoverAll", formula: "" }] },
          summon: { mode: "cr", prompt: true },
          match: { disposition: true },
          profiles: [{ name: "", count: "1", cr: "6", types: ["fiend"] }],
          range: { value: "60", units: "ft", special: "", override: true },
          duration: { value: "1", units: "hour", special: "", override: true },
        } as Partial<I5eActivity>,
      }, {
        generateSummon: true,
        activationOverride: {
          type: "action",
          value: 1,
          condition: "While cursed, speak a devil's true name: a devil of challenge rating 6 or lower (the picker lists every fiend: choose a devil) appears in an unoccupied space you can see within 60 feet. It rolls its own initiative, and you can tell it what to do on its next turn (no action required); otherwise it attacks creatures in reach that attacked it. It returns to its plane after 1 hour or at 0 hit points",
        },
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Bound by Hellish Chains",
        activitiesMatch: [`${HeartOfDamnedIntervention.DAMNATION} (Cleric)`, `${HeartOfDamnedIntervention.DAMNATION} (Paladin)`],
        changes: [DDBEnricherData.ChangeHelper.movementMultiplierChange("0.5", 20)],
        options: {
          transfer: false,
          durationSeconds: 60,
          description: "Your speed is halved and you take 1d12 fire damage at the start of each of your turns. Repeat the Charisma saving throw at the end of each of your turns, ending the effect on a success.",
        },
      },
    ];
  }

}
