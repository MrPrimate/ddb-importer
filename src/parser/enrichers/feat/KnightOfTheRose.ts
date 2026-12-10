import { DICTIONARY } from "../../../config/_module";
import DDBEnricherData from "../data/DDBEnricherData";
import Generic from "./Generic";
import { chosenAbility } from "./_ChosenAbility";
import { rangePatch } from "../data/ActivityShapes";

const ABILITIES = [
  { key: "con", label: /constitution/i, name: "Constitution" },
  { key: "wis", label: /wisdom/i, name: "Wisdom" },
  { key: "cha", label: /charisma/i, name: "Charisma" },
];

/**
 * Dragonlance Knight of the Rose. Bolstering Rally grants one creature within 30 feet (you
 * included) 1d8 + your Proficiency Bonus + the modifier of the ability this feat increased in
 * temporary hit points. DDB ships the action only once that ability is picked, carrying it as the
 * action's ability; routed here by name, it becomes the temp HP heal. The feat mule collects one
 * copy of the action per ability option, so a munched feat gets one heal per candidate ability, as
 * the official content does; without the action and without a pick the feat builds that set itself.
 * Extends Generic so DDB's action-matched activities still build on the feat.
 */
export default class KnightOfTheRose extends Generic {

  static BOLSTERING_RALLY = "Knight of the Rose: Bolstering Rally";

  static healing(ability: string): I5eDamagePart {
    return DDBEnricherData.basicDamagePart({
      number: 1,
      denomination: 8,
      bonus: `@prof + @abilities.${ability}.mod`,
      types: ["temphp"],
    });
  }

  static activityData(name: string, ability: string): IDDBActivityData {
    return {
      name,
      type: DDBEnricherData.ACTIVITY_TYPES.HEAL,
      activationType: "bonus",
      targetType: "creature",
      targetCount: "1",
      data: {
        range: rangePatch({ units: "ft", value: "30" }),
        healing: KnightOfTheRose.healing(ability),
      },
    };
  }

  get isRally(): boolean {
    return this.name === KnightOfTheRose.BOLSTERING_RALLY;
  }

  /**
   * The feat mule collects DDB's Bolstering Rally copies, one per ability option; when they are
   * present they build the heals (one per option), so the hand-built set stands down.
   */
  get #hasRallyActions(): boolean {
    const featId = this.ddbParser.ddbDefinition?.id;
    return (this.ddbParser.ddbData?.character?.actions?.feat ?? [])
      .some((action) => action.componentId === featId && action.name === KnightOfTheRose.BOLSTERING_RALLY);
  }

  get #unpicked(): boolean {
    return !this.isAction && !this.#hasRallyActions && chosenAbility(this, ABILITIES) === null;
  }

  get #actionAbility(): string {
    const definition = this.ddbParser.ddbDefinition;
    const statId = definition && "abilityModifierStatId" in definition ? definition.abilityModifierStatId : null;
    return DICTIONARY.actor.abilities.find((stat) => stat.id === statId)?.value ?? ABILITIES[0].key;
  }

  override get type(): IDDBActivityType | null {
    if (this.isRally || this.#unpicked) return DDBEnricherData.ACTIVITY_TYPES.HEAL;
    return null;
  }

  override get activity(): IDDBActivityData | null {
    if (this.isRally) return KnightOfTheRose.activityData(KnightOfTheRose.BOLSTERING_RALLY, this.#actionAbility);
    if (this.#unpicked) {
      return {
        ...KnightOfTheRose.activityData(`Bolstering Rally (${ABILITIES[0].name})`, ABILITIES[0].key),
        addItemConsume: true,
      };
    }
    return null;
  }

  // Generic builds DDB's action-matched activities; the other abilities' heals add to them
  override get addToDefaultAdditionalActivities(): boolean {
    return this.#unpicked;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (!this.#unpicked) return [];
    return ABILITIES.slice(1).map((ability) => ({
      duplicate: true,
      overrides: {
        name: `Bolstering Rally (${ability.name})`,
        data: { healing: KnightOfTheRose.healing(ability.key) },
      },
    }));
  }

  override get override(): IDDBOverrideData | null {
    if (!this.#unpicked) return null;
    return {
      uses: this._getUsesWithSpent({ type: "feat", name: "Bolstering Rally", max: "@prof", period: "lr" }),
    };
  }

}
