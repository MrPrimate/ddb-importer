import DDBEnricherData from "../data/DDBEnricherData";
import { activityActivation, rangePatch, targetPatch } from "../data/ActivityShapes";

export default class InspiringLeader extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.NONE;
  }

  static ABILITY_CHOICES: Record<string, "wis" | "cha"> = {
    Wisdom: "wis",
    Charisma: "cha",
  };

  /**
   * The temp HP keys off the ability the feat increased. A character import carries
   * that choice, so it gets the one matching activity; the mule/muncher import does
   * not, so it gets both and the user deletes the one that does not apply.
   */
  get _chosenAbility(): "wis" | "cha" | null {
    if (this.ddbParser.isMuncher) return null;
    const chosen = this.ddbParser._chosen?.find((choice) => choice.label in InspiringLeader.ABILITY_CHOICES)?.label;
    return chosen ? InspiringLeader.ABILITY_CHOICES[chosen] : null;
  }

  /**
   * The temp HP activity: level plus the ability modifier, for up to six allies within 30 feet.
   * DDB ships the 2024 "Bolstering Performance" action only once the feat's ability is picked,
   * and the 2014 feat has no action at all, so both are built here.
   */
  _temporaryHitPoints({ name, ability, activation }: {
    name: string;
    ability: "wis" | "cha";
    activation: I5eActivityActivation;
  }): IDDBAdditionalActivity {
    return {
      init: {
        name,
        type: DDBEnricherData.ACTIVITY_TYPES.HEAL,
      },
      build: {
        generateActivation: true,
        generateRange: true,
        generateTarget: true,
        generateHealing: true,
        generateConsumption: false,
        activationOverride: activation,
        rangeOverride: rangePatch({ units: "ft", value: "30", special: "" }),
        targetOverride: targetPatch({
          type: "ally",
          count: "6",
          choice: true,
          special: "Up to six allies, which can include yourself",
        }),
        healingPart: DDBEnricherData.basicDamagePart({
          customFormula: `@details.level + @abilities.${ability}.mod`,
          type: "temphp",
        }),
      },
    };
  }

  /**
   * The generated ids of the 2024 temp HP activities, pinned so each one's long rest forward can
   * point at it: the chosen variant alone, or the Wisdom and Charisma pair the muncher builds.
   */
  static BOLSTERING_IDS = {
    chosen: "addBolPerTemHP0I",
    wis: "addBolsPeTeHPWi0",
    cha: "addBolsPeTeHPCh1",
  };

  _bolsteringPerformance(ability: "wis" | "cha", { suffix = true } = {}): IDDBAdditionalActivity[] {
    const label = ability === "wis" ? "Wisdom" : "Charisma";
    const name = `Bolstering Performance: Temp HP${suffix ? ` (${label})` : ""}`;
    const id = suffix ? InspiringLeader.BOLSTERING_IDS[ability] : InspiringLeader.BOLSTERING_IDS.chosen;
    return [
      {
        ...this._temporaryHitPoints({
          name,
          ability,
          activation: activityActivation({
            type: "shortRest",
            value: 1,
            condition: "After you finish a Short or Long Rest",
          }),
        }),
        overrides: { id },
      },
      DDBEnricherData.longRestForward({ targetId: id, name, condition: "After you finish a Long Rest" }),
    ];
  }

  /** The 2014 feat: a 10-minute speech, Charisma based; a creature benefits once per rest. */
  get _inspiringSpeech(): IDDBAdditionalActivity {
    return this._temporaryHitPoints({
      name: "Inspiring Speech",
      ability: "cha",
      activation: activityActivation({
        type: "minute",
        value: 10,
        condition: "A creature can't gain these temporary hit points again until it finishes a Short or Long Rest",
      }),
    });
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.is2014) return [this._inspiringSpeech];
    const chosen = this._chosenAbility;
    if (chosen) return this._bolsteringPerformance(chosen, { suffix: false });
    // both targets before either forward, so the pair keeps its index-based ids
    const [wis, wisForward] = this._bolsteringPerformance("wis");
    const [cha, chaForward] = this._bolsteringPerformance("cha");
    return [wis, cha, wisForward, chaForward];
  }

}
