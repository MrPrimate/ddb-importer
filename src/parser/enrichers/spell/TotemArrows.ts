import DDBEnricherData from "../data/DDBEnricherData";
import { repeatSave, SELF_TARGET, slotFreeActivity } from "./_SlotFreeActivity";
import { activityActivation, activitySave, bonusActivation, targetPatch } from "../data/ActivityShapes";

/** The spirits a quiver can hold, with the slot-free activity a hit (or for Hawk, a target) gets. */
const SPIRITS: { name: string; text: string }[] = [
  { name: "Cat", text: "An extra 1d6 slashing damage, 2d6 if the attack roll had advantage." },
  { name: "Elk", text: "An extra 1d6 bludgeoning damage, and a Strength save or be knocked Prone or shoved 5 feet in a direction of your choice." },
  { name: "Hawk", text: "The attack ignores half and three-quarters cover." },
  { name: "Hogweed", text: "A Constitution save or be Blinded until the end of its next turn." },
  { name: "Psilocybin", text: "A Wisdom save or begin tripping for the spell's duration: at the start of each of its turns it rolls a d4, and on a 1 it is Incapacitated until the end of that turn and the effect ends." },
  { name: "Roc", text: "A Strength save or its speed becomes 0 and it is lifted 20 feet into the air until the end of its next turn, when it begins falling." },
  { name: "Snake", text: "An extra 1d6 poison damage, and a Constitution save or be Poisoned for the spell's duration, repeating the save at the end of each of its turns." },
  { name: "Spider", text: "A Dexterity save or be Restrained until the end of its next turn; it can use its action to make a Strength (Athletics) or Dexterity (Acrobatics) check against your spell save DC to end it." },
];

/**
 * The quiver's ammunition carries one spirit at a time: Cast and the slot-free Change Spirit (a
 * Bonus Action) apply that spirit's marker to the caster (midi asks for one; the previous marker is
 * removed by hand, as its description says). DDB rolled every spirit's damage together as the
 * cast. Each spirit's rider on a hit is its own slot-free activity: Cat (two damage rolls, with and
 * without advantage), Elk (damage with the save; Prone, one of the caster's two choices on a
 * failure, is Elk Knock Prone), Hogweed, Psilocybin, Roc, Snake (damage with the save, Poisoned
 * with a repeat save) and Spider. Tripping and Snake's Poisoned last the spell's hour (8 hours from
 * a 5th-level slot, which is text) and join its concentration, as the spirit markers do.
 */
export default class TotemArrows extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      removeDamageParts: true,
      data: {
        sort: 1,
        target: targetPatch({ type: "self", override: true }),
        midiProperties: { chooseEffects: true },
      },
    };
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  /** `join`: the rider lasts the spell's duration, so it joins the spell's concentration. */
  #save(name: string, ability: string, sort: number, { damage, join = false }: { damage?: I5eDamagePart; join?: boolean } = {}): IDDBAdditionalActivity {
    return slotFreeActivity({
      name,
      type: DDBEnricherData.ACTIVITY_TYPES.SAVE,
      activation: activityActivation({
        type: "special",
        value: 1,
        condition: `A creature is hit by ammunition from the quiver while it holds the ${name.split(" ")[0]} spirit`,
      }),
      build: {
        generateSave: true,
        saveOverride: activitySave({ ability: [ability], calculation: "spellcasting" }),
        generateDamage: !!damage,
        ...(damage ? { onSave: "full", damageParts: [damage] } : {}),
      },
      overrides: { ...(damage ? { allowCritical: true } : {}), data: { sort, ...(join ? { flags: { ddbimporter: { joinConcentration: true } } } : {}) } },
    });
  }

  #damage(name: string, number: number, type: string, sort: number, condition: string): IDDBAdditionalActivity {
    return slotFreeActivity({
      name,
      type: DDBEnricherData.ACTIVITY_TYPES.DAMAGE,
      activation: activityActivation({ type: "special", value: 1, condition }),
      build: {
        noeffect: true,
        generateDamage: true,
        damageParts: [DDBEnricherData.basicDamagePart({ number, denomination: 6, type, scalingMode: "none", scalingNumber: null })],
      },
      overrides: { allowCritical: true, data: { sort } },
    });
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const d6 = (type: string) => DDBEnricherData.basicDamagePart({ number: 1, denomination: 6, type, scalingMode: "none", scalingNumber: null });
    return [
      slotFreeActivity({
        name: "Change Spirit",
        type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
        activation: bonusActivation(),
        target: SELF_TARGET,
        build: { generateDamage: false },
        overrides: { data: { sort: 2, midiProperties: { chooseEffects: true }, flags: { ddbimporter: { joinConcentration: true } } } },
      }),
      this.#damage("Cat Damage", 1, "slashing", 3, "A creature is hit by ammunition from the quiver while it holds the Cat spirit"),
      this.#damage("Cat Damage (Advantage)", 2, "slashing", 4, "As Cat Damage, when the attack roll had advantage"),
      this.#save("Elk Save", "str", 5, { damage: d6("bludgeoning") }),
      // Prone is one of two outcomes the caster picks, so midi must not apply it on every failure
      slotFreeActivity({
        name: "Elk Knock Prone",
        type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "The target fails the Elk Save and you knock it Prone rather than shove it",
        }),
        build: { generateDamage: false },
        overrides: { data: { sort: 5 } },
      }),
      this.#save("Hogweed Save", "con", 6),
      this.#save("Psilocybin Save", "wis", 7, { join: true }),
      this.#save("Roc Save", "str", 8),
      this.#save("Snake Save", "con", 9, { damage: d6("poison"), join: true }),
      this.#save("Spider Save", "dex", 10),
      repeatSave("con", "At the end of each of a Snake-poisoned creature's turns; a success ends the Poisoned condition"),
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    const hour = { durationSeconds: 3600, expiry: null };
    return [
      ...SPIRITS.map((spirit): IDDBEffectHint => ({
        name: `Totem Arrows: ${spirit.name} Spirit`,
        activitiesMatch: ["Cast", "Change Spirit"],
        options: {
          expiry: null,
          description: `The ammunition in your quiver holds the ${spirit.name} spirit, affecting each creature it hits (for Hawk, each it targets). ${spirit.text} Remove the previous spirit's effect when you change it.`,
        },
      })),
      {
        name: "Totem Arrows: Prone",
        activityMatch: "Elk Knock Prone",
        statuses: ["Prone"],
        options: { durationSeconds: null, expiry: null, description: "You are knocked Prone." },
      },
      {
        name: "Totem Arrows: Blinded",
        activityMatch: "Hogweed Save",
        statuses: ["Blinded"],
        options: { expiry: "targetEnd", description: "You are Blinded until the end of your next turn." },
      },
      {
        name: "Totem Arrows: Tripping",
        activityMatch: "Psilocybin Save",
        options: { ...hour, description: "You are tripping: roll a d4 at the start of each of your turns. On a 1 you are Incapacitated until the end of that turn and this effect ends; on a 2-4 you behave as normal." },
      },
      {
        name: "Totem Arrows: Lifted",
        activityMatch: "Roc Save",
        options: { expiry: "targetEnd", description: "Your speed is 0 and you are lifted 20 feet into the air until the end of your next turn, when you begin falling." },
        changes: [
          DDBEnricherData.ChangeHelper.movementMultiplierChange("0"),
        ],
      },
      {
        name: "Totem Arrows: Poisoned",
        activityMatch: "Snake Save",
        statuses: ["Poisoned"],
        options: { ...hour, description: "You are Poisoned for the spell's duration. Repeat the Constitution save at the end of each of your turns, ending the effect on a success." },
        midiChanges: [
          DDBEnricherData.ChangeHelper.overTimeSaveChange({ document: this.data, turn: "end", saveAbility: "con", dc: "@attributes.spell.dc" }),
        ],
      },
      {
        name: "Totem Arrows: Restrained",
        activityMatch: "Spider Save",
        statuses: ["Restrained"],
        options: { expiry: "targetEnd", description: "You are Restrained until the end of your next turn. You can use your action to make a Strength (Athletics) or Dexterity (Acrobatics) check against the caster's spell save DC, ending the effect on a success." },
      },
    ];
  }

}
